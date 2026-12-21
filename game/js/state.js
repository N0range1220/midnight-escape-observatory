// state.js — the game state model: one escape attempt's locks, inventory,
// timer and progress, plus the objective text and grade derived from it.

import { generatePuzzles, symbolById } from './rng.js';

export const TIME_TOTAL = 360; // six minutes of lantern light
export const HINT_COST = 10;
export const MISTAKE_COST = 5;

export const ITEMS = {
  brassKey: { id: 'brassKey', name: 'Brass Key', icon: '🗝', blurb: 'Warm from the hidden drawer.' },
  flask: { id: 'flask', name: 'Empty Flask', icon: '⚗', blurb: 'Clean glass, ready to brew.' },
  herb: { id: 'herb', name: 'Moon Herb', icon: '🌿', blurb: 'Pale leaves that glow faintly.' },
  potion: { id: 'potion', name: 'Glowing Potion', icon: '✨', blurb: 'It shines like bottled moonlight.' },
  crystal: { id: 'crystal', name: 'Dawn Crystal', icon: '◆', blurb: 'Cold, bright, humming softly.' },
};

export function createState(seed) {
  const puzzles = generatePuzzles(seed);
  return {
    seed,
    puzzles,
    phase: 'title', // title | playing | won | lost
    timeLeft: TIME_TOTAL,
    hintsUsed: 0,
    mistakes: 0,
    // Lock 1 — the star-chart books
    bookProgress: 0,
    booksDone: false,
    drawerOpen: false,
    keyTaken: false,
    // Lock 2 — potion, mirror and safe
    cabinetUnlocked: false,
    flaskTaken: false,
    herbTaken: false,
    potionMade: false,
    mirrorLit: false,
    safeOpen: false,
    crystalTaken: false,
    // Lock 3 — the crystal door
    crystalInserted: false,
    dials: [...puzzles.dialStart],
    doorOpen: false,
    // shared
    inventory: [],
    selected: null,
    keypadOpen: false,
    keypadEntry: '',
    message: '',
    trail: [],
    lastProgressElapsed: 0,
    grade: null,
  };
}

export function elapsed(state) {
  return TIME_TOTAL - state.timeLeft;
}

export function locksSolved(state) {
  return (state.booksDone ? 1 : 0) + (state.safeOpen ? 1 : 0) + (state.doorOpen ? 1 : 0);
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function addItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function removeItem(state, id) {
  state.inventory = state.inventory.filter((x) => x !== id);
  if (state.selected === id) state.selected = null;
}

export function noteProgress(state) {
  state.lastProgressElapsed = elapsed(state);
}

export function secondsSinceProgress(state) {
  return elapsed(state) - state.lastProgressElapsed;
}

// The current objective banner: which lock, what to do, and the next step.
export function objectiveFor(state) {
  if (state.phase === 'won') return { lock: 3, title: 'You escaped!', next: 'Dawn breaks over the observatory.' };
  if (state.phase === 'lost') return { lock: locksSolved(state), title: 'The lantern died', next: 'The locks reset. Try again.' };
  if (!state.booksDone) {
    const nextSym = symbolById(state.puzzles.bookOrder[state.bookProgress]);
    return {
      lock: 1,
      title: 'Lock 1 · The Star-Chart Books',
      next: `Read the star chart, then press the books in order. Next: ${nextSym.glyph} ${nextSym.name} (${state.bookProgress + 1} of 4).`,
    };
  }
  if (!state.keyTaken) return { lock: 1, title: 'Lock 1 solved', next: 'A hidden drawer slid open — take the Brass Key.' };
  if (!state.cabinetUnlocked) return { lock: 2, title: 'Lock 2 · Potion & Safe', next: 'Select the Brass Key, then click the locked cabinet.' };
  if (!state.flaskTaken || !state.herbTaken) return { lock: 2, title: 'Lock 2 · Potion & Safe', next: 'Take the Empty Flask and the Moon Herb from the cabinet.' };
  if (!state.potionMade) return { lock: 2, title: 'Lock 2 · Potion & Safe', next: 'Combine: select the Flask, then click the Moon Herb (or the other way round).' };
  if (!state.mirrorLit) return { lock: 2, title: 'Lock 2 · Potion & Safe', next: 'Select the Glowing Potion and use it on the dark mirror.' };
  if (!state.safeOpen) return { lock: 2, title: 'Lock 2 · Potion & Safe', next: `The mirror shows code ${state.puzzles.code}. Click the safe and enter it.` };
  if (!state.crystalTaken) return { lock: 2, title: 'Lock 2 solved', next: 'The safe is open — take the Dawn Crystal.' };
  if (!state.crystalInserted) return { lock: 3, title: 'Lock 3 · The Crystal Door', next: 'Select the Dawn Crystal and click the door’s crystal slot.' };
  const target = state.puzzles.dialTarget.map((id) => symbolById(id).glyph).join(' ');
  return { lock: 3, title: 'Lock 3 · The Crystal Door', next: `Set the three dials to the plaque order ${target}, then pull the lever.` };
}

// The hint text for wherever the player is stuck (costs HINT_COST seconds).
export function hintFor(state) {
  return objectiveFor(state).next;
}

export function gradeFor(state) {
  const left = state.timeLeft;
  if (left >= 210 && state.hintsUsed === 0) return 'S';
  if (left >= 150) return 'A';
  if (left >= 90) return 'B';
  if (left >= 40) return 'C';
  return 'D';
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
