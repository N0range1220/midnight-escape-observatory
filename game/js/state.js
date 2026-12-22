// state.js — the game state model: one escape attempt's locks, inventory,
// timer, clue journal, star-notes, badges and progress, plus the
// objective text, grade and ending tier derived from it.

import { generatePuzzles, moonPhaseAt, symbolById } from './rng.js';

export const TIME_TOTAL = 360; // six minutes of lantern light
export const HINT_COST = 10;
export const MISTAKE_COST = 5;

export const ITEMS = {
  brassKey: { id: 'brassKey', name: 'Brass Key', icon: '🗝', blurb: 'Warm from the hidden drawer.' },
  flask: { id: 'flask', name: 'Empty Flask', icon: '⚗', blurb: 'Clean glass, ready to brew.' },
  herb: { id: 'herb', name: 'Moon Herb', icon: '🌿', blurb: 'Pale leaves that glow faintly.' },
  potion: { id: 'potion', name: 'Glowing Potion', icon: '✨', blurb: 'It shines like bottled moonlight.' },
  lens: { id: 'lens', name: 'Star Lens', icon: '🔍', blurb: 'A lens ground to focus dawn light.' },
  crystal: { id: 'crystal', name: 'Dawn Crystal', icon: '◆', blurb: 'Cold, bright, humming softly.' },
  focusedCrystal: { id: 'focusedCrystal', name: 'Focused Crystal', icon: '🔆', blurb: 'Crystal seated in the Star Lens — dawn, focused.' },
};

// Twelve achievement badges. Earned states show in the HUD strip during
// play and in full on the victory screen.
export const BADGES = [
  { id: 'firstLock', icon: '🔑', name: 'First Lock', how: 'Open Lock 1 — the star-chart books.' },
  { id: 'starReader', icon: '🔭', name: 'Star Reader', how: 'Read the star chart into your journal.' },
  { id: 'alchemist', icon: '⚗', name: 'Alchemist', how: 'Brew the Glowing Potion.' },
  { id: 'codebreaker', icon: '🔢', name: 'Codebreaker', how: 'Crack the safe with the mirror code.' },
  { id: 'noHints', icon: '🦉', name: 'No Hints', how: 'Escape without using a hint.' },
  { id: 'perfectHands', icon: '✨', name: 'Perfect Hands', how: 'Escape with zero mistakes.' },
  { id: 'speedRunner', icon: '⚡', name: 'Speed Runner', how: 'Escape with 2:30 or more of light left.' },
  { id: 'dawnKeeper', icon: '🌅', name: 'Dawn Keeper', how: 'Find all 3 hidden Star-Notes.' },
  { id: 'constellation', icon: '🌌', name: 'Constellation', how: 'Trace the 5-star constellation in clue order.' },
  { id: 'journalKeeper', icon: '📚', name: 'Journal Keeper', how: 'Record 10 clues in your journal.' },
  { id: 'moonKeeper', icon: '🌙', name: 'Moon Keeper', how: 'Align the Moon Dial to tonight’s phase.' },
  { id: 'curiousEye', icon: '🧭', name: 'Curious Eye', how: 'Examine the clock, rug, candles and moon plant.' },
];

export function badgeById(id) {
  return BADGES.find((b) => b.id === id);
}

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
    // Lock 2 — moon dial, potion, mirror and safe
    cabinetUnlocked: false,
    flaskTaken: false,
    herbTaken: false,
    potionMade: false,
    moonPhase: puzzles.moonStart,
    moonSolved: false,
    mirrorLit: false,
    safeOpen: false,
    crystalTaken: false,
    // Lock 3 — the crystal door
    lensTaken: false,
    focusedMade: false,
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
    // clue journal: auto-recorded discoveries, in the order found
    journal: [],
    journalOpen: false,
    // three hidden Star-Notes at examinable hotspots
    notes: { telescope: false, globe: false, portrait: false },
    // lore hotspots already examined (journal lore is recorded once)
    examined: {},
    // constellation mini-puzzle (optional, rewards lantern light)
    constellationOpen: false,
    constellationProgress: 0,
    constellationSolved: false,
    constellationResets: 0,
    constellationReward: 0,
    // badges
    badges: [],
    pendingBadges: [],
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

// ---- clue journal ----

export function addJournal(state, id, title, text) {
  if (state.journal.some((e) => e.id === id)) return false;
  state.journal.push({ id, title, text });
  if (state.journal.length >= 10) awardBadge(state, 'journalKeeper');
  return true;
}

export function hasJournal(state, id) {
  return state.journal.some((e) => e.id === id);
}

export function cluesFound(state) {
  return state.journal.length;
}

// ---- star-notes ----

export function notesCount(state) {
  return Object.values(state.notes).filter(Boolean).length;
}

// ---- badges ----

export function awardBadge(state, id) {
  if (state.badges.includes(id)) return false;
  state.badges.push(id);
  state.pendingBadges.push(id);
  return true;
}

export function badgesCount(state) {
  return state.badges.length;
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
      next: `Read the star chart (J opens your journal), then press the books in order. Next: ${nextSym.glyph} ${nextSym.name} (${state.bookProgress + 1} of 4).`,
    };
  }
  if (!state.keyTaken) return { lock: 1, title: 'Lock 1 solved', next: 'A hidden drawer slid open — take the Brass Key.' };
  if (!state.cabinetUnlocked) return { lock: 2, title: 'Lock 2 · Moon, Potion & Safe', next: 'Select the Brass Key, then click the locked cabinet.' };
  if (!state.flaskTaken || !state.herbTaken) return { lock: 2, title: 'Lock 2 · Moon, Potion & Safe', next: 'Take the Empty Flask and the Moon Herb from the cabinet.' };
  if (!state.potionMade) return { lock: 2, title: 'Lock 2 · Moon, Potion & Safe', next: 'Combine: select the Flask, then click the Moon Herb (or the other way round).' };
  if (!state.moonSolved) {
    const target = moonPhaseAt(state.puzzles.moonTarget);
    return { lock: 2, title: 'Lock 2 · Moon, Potion & Safe', next: `Turn the Moon Dial (window) to ${target.glyph} ${target.name}.` };
  }
  if (!state.mirrorLit) return { lock: 2, title: 'Lock 2 · Moon, Potion & Safe', next: 'Select the Glowing Potion and use it on the dark mirror.' };
  if (!state.safeOpen) return { lock: 2, title: 'Lock 2 · Moon, Potion & Safe', next: `The mirror shows code ${state.puzzles.code} (saved in your journal). Click the safe and enter it.` };
  if (!state.crystalTaken) return { lock: 2, title: 'Lock 2 solved', next: 'The safe is open — take the Dawn Crystal.' };
  if (!state.lensTaken) return { lock: 3, title: 'Lock 3 · The Crystal Door', next: 'Take the Star Lens from the alchemy table — the crystal needs focusing.' };
  if (!state.focusedMade) return { lock: 3, title: 'Lock 3 · The Crystal Door', next: 'Combine: select the Dawn Crystal, then click the Star Lens to focus it.' };
  if (!state.crystalInserted) return { lock: 3, title: 'Lock 3 · The Crystal Door', next: 'Select the Focused Crystal and click the door’s crystal slot.' };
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

// Graded endings, from light left, hints, mistakes and Star-Notes found:
// Gold Dawn — a flawless, note-complete escape with light to spare;
// Silver Dawn — a clean escape with most notes; Dawn Escape — any win.
export function endingTierFor(state) {
  const notes = notesCount(state);
  if (state.timeLeft >= 150 && state.hintsUsed === 0 && state.mistakes <= 1 && notes === 3) {
    return { id: 'gold', icon: '🥇', name: 'Gold Dawn', blurb: 'A flawless escape — every Star-Note found, no hints, light to spare. The observatory bows to you.' };
  }
  if (state.timeLeft >= 90 && state.hintsUsed <= 1 && state.mistakes <= 3 && notes >= 2) {
    return { id: 'silver', icon: '🥈', name: 'Silver Dawn', blurb: 'A clean escape under a silver sky. A note or two still sleeps in the room…' };
  }
  return { id: 'dawn', icon: '🌅', name: 'Dawn Escape', blurb: 'You slipped out as the first light touched the dome. The room keeps a few secrets for next time.' };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
