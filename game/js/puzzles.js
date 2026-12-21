// puzzles.js — the three locks' rules: book order, key and cabinet, the
// potion combine, the mirror reveal, the safe keypad, and the crystal door.
// Each action returns { ok, message, sound } and mutates the state.

import { nextSymbol, symbolById } from './rng.js';
import {
  HINT_COST, MISTAKE_COST, addItem, hasItem, noteProgress, removeItem,
} from './state.js';

function result(ok, message, sound) {
  return { ok, message, sound };
}

function applyPenalty(state, seconds) {
  state.mistakes += 1;
  state.timeLeft = Math.max(1, state.timeLeft - seconds);
}

export function pressBook(state, symbolId) {
  if (state.booksDone) return result(true, 'The four books rest tilted. The drawer is already open.', 'click');
  const expected = state.puzzles.bookOrder[state.bookProgress];
  if (symbolId === expected) {
    state.bookProgress += 1;
    noteProgress(state);
    if (state.bookProgress >= 4) {
      state.booksDone = true;
      state.drawerOpen = true;
      state.trail.push('Lock 1: pressed the star-chart books in order — hidden drawer opened.');
      return result(true, 'Click… click… thunk! A hidden drawer slides open under the shelf. A Brass Key glints inside.', 'drawer');
    }
    const sym = symbolById(symbolId);
    return result(true, `The ${sym.name} book tilts with a soft click. ${state.bookProgress} of 4 — keep following the chart.`, 'book');
  }
  state.bookProgress = 0;
  applyPenalty(state, MISTAKE_COST);
  return result(false, `Wrong book — the shelf resets with a dull clunk (−${MISTAKE_COST}s). Start again from the chart's first symbol.`, 'fail');
}

export function takeKey(state) {
  if (!state.drawerOpen) return result(false, 'The drawer is shut fast. The star chart above the books looks like a clue…', 'click');
  if (state.keyTaken) return result(true, 'The drawer is empty now.', 'click');
  state.keyTaken = true;
  addItem(state, 'brassKey');
  state.selected = 'brassKey';
  noteProgress(state);
  return result(true, 'You take the Brass Key. It is already selected — now find what it opens.', 'pickup');
}

export function clickCabinet(state) {
  if (state.cabinetUnlocked) return result(true, 'The cabinet stands open: an Empty Flask and a sprig of Moon Herb.', 'click');
  if (state.selected === 'brassKey') {
    state.cabinetUnlocked = true;
    noteProgress(state);
    state.trail.push('Unlocked the alchemy cabinet with the Brass Key.');
    return result(true, 'The Brass Key turns smoothly. Inside: an Empty Flask and a glowing sprig of Moon Herb.', 'unlock');
  }
  if (hasItem(state, 'brassKey')) return result(false, 'Locked. Select the Brass Key in your inventory, then click the cabinet.', 'fail');
  return result(false, 'Locked tight, with a brass keyhole. Something in this room must open it.', 'fail');
}

export function pickupFlask(state) {
  if (!state.cabinetUnlocked) return result(false, 'The flask sits behind the cabinet glass. Unlock the cabinet first.', 'fail');
  if (state.flaskTaken) return result(true, 'The flask is already in your hands.', 'click');
  state.flaskTaken = true;
  addItem(state, 'flask');
  noteProgress(state);
  return result(true, 'You take the Empty Flask. It begs for something to brew.', 'pickup');
}

export function pickupHerb(state) {
  if (!state.cabinetUnlocked) return result(false, 'The herb sits behind the cabinet glass. Unlock the cabinet first.', 'fail');
  if (state.herbTaken) return result(true, 'The herb is already in your hands.', 'click');
  state.herbTaken = true;
  addItem(state, 'herb');
  noteProgress(state);
  return result(true, 'You take the Moon Herb. Its leaves shimmer faintly blue.', 'pickup');
}

export function combineItems(state, a, b) {
  const pair = [a, b].sort().join('+');
  if (pair === 'flask+herb') {
    removeItem(state, 'flask');
    removeItem(state, 'herb');
    addItem(state, 'potion');
    state.potionMade = true;
    state.selected = 'potion';
    noteProgress(state);
    state.trail.push('Brewed the Glowing Potion from flask and Moon Herb.');
    return result(true, 'The herb dissolves in a swirl of blue sparks — a Glowing Potion! It is selected and ready.', 'combine');
  }
  return result(false, 'Those two do not combine. Think about what the room is asking for.', 'fail');
}

export function clickMirror(state) {
  if (state.mirrorLit) {
    return result(true, `The mirror still glows with the safe code: ${state.puzzles.code}.`, 'reveal');
  }
  if (state.selected === 'potion') {
    state.mirrorLit = true;
    noteProgress(state);
    state.trail.push(`Poured potion light over the mirror — code ${state.puzzles.code} revealed.`);
    return result(true, `You anoint the dark mirror with potion light. Four digits burn through the gloom: ${state.puzzles.code}. That must be the safe code!`, 'reveal');
  }
  if (hasItem(state, 'potion')) return result(false, 'The mirror is pitch dark. Select the Glowing Potion, then use it on the mirror.', 'fail');
  return result(false, 'A tall mirror, black as deep water. Something bright might wake it.', 'click');
}

export function openKeypad(state) {
  if (state.safeOpen) return result(true, 'The safe hangs open and empty.', 'click');
  state.keypadOpen = true;
  state.keypadEntry = '';
  return result(true, 'A four-digit keypad. The mirror across the room may know the code…', 'beep');
}

export function keypadDigit(state, digit) {
  if (state.keypadEntry.length >= 4) return result(false, 'Four digits is all the keypad takes. Enter, or clear.', 'fail');
  state.keypadEntry += digit;
  return result(true, '', 'beep');
}

export function keypadClear(state) {
  state.keypadEntry = '';
  return result(true, 'Keypad cleared.', 'beep');
}

export function submitCode(state) {
  if (state.keypadEntry.length < 4) return result(false, 'Enter all four digits first.', 'fail');
  if (state.keypadEntry === state.puzzles.code) {
    state.safeOpen = true;
    state.keypadOpen = false;
    state.keypadEntry = '';
    noteProgress(state);
    state.trail.push('Lock 2: entered the mirror code — the safe opened.');
    return result(true, 'CLUNK. The safe door swings wide — inside rests the Dawn Crystal!', 'safe');
  }
  state.keypadEntry = '';
  applyPenalty(state, MISTAKE_COST);
  return result(false, `Bzzzt — wrong code (−${MISTAKE_COST}s). Read the digits glowing on the mirror and try again.`, 'fail');
}

export function takeCrystal(state) {
  if (!state.safeOpen) return result(false, 'The safe is shut. Its keypad wants four digits.', 'fail');
  if (state.crystalTaken) return result(true, 'The crystal is already yours.', 'click');
  state.crystalTaken = true;
  addItem(state, 'crystal');
  state.selected = 'crystal';
  noteProgress(state);
  return result(true, 'You lift the Dawn Crystal. It hums against your palm — the door must want this.', 'pickup');
}

export function insertCrystal(state) {
  if (state.crystalInserted) return result(true, 'The crystal already glows in its slot.', 'click');
  if (state.selected === 'crystal') {
    state.crystalInserted = true;
    removeItem(state, 'crystal');
    noteProgress(state);
    state.trail.push('Set the Dawn Crystal into the door slot.');
    return result(true, 'The Dawn Crystal seats with a chime and lights the dials. Now match the plaque order.', 'reveal');
  }
  if (hasItem(state, 'crystal')) return result(false, 'Select the Dawn Crystal, then click the slot.', 'fail');
  return result(false, 'An empty crystal-shaped slot. The safe probably held what fits here.', 'fail');
}

export function cycleDial(state, index) {
  state.dials[index] = nextSymbol(state.dials[index]);
  noteProgress(state);
  const sym = symbolById(state.dials[index]);
  return result(true, `Dial ${index + 1} clicks to ${sym.glyph} ${sym.name}.`, 'dial');
}

export function dialsMatch(state) {
  return state.dials.join() === state.puzzles.dialTarget.join();
}

export function pullLever(state) {
  if (!state.crystalInserted) {
    applyPenalty(state, MISTAKE_COST);
    return result(false, `The lever grinds and refuses (−${MISTAKE_COST}s). The door needs the Dawn Crystal in its slot first.`, 'fail');
  }
  if (!dialsMatch(state)) {
    const right = state.dials.filter((d, i) => d === state.puzzles.dialTarget[i]).length;
    applyPenalty(state, MISTAKE_COST);
    return result(false, `The door shudders but stays shut (−${MISTAKE_COST}s). ${right} of 3 dials match the plaque — check the order above the door.`, 'fail');
  }
  state.doorOpen = true;
  state.phase = 'won';
  state.trail.push('Lock 3: crystal set, dials matched, lever pulled — the door opened.');
  return result(true, 'The crystal flares, gears sing, and the great door swings open onto the dawn!', 'victory');
}

export function applyHint(state) {
  state.hintsUsed += 1;
  state.timeLeft = Math.max(1, state.timeLeft - HINT_COST);
  noteProgress(state);
  return result(true, '', 'click');
}

export function tickTimer(state, dtSeconds) {
  if (state.phase !== 'playing') return false;
  state.timeLeft -= dtSeconds;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'lost';
    state.keypadOpen = false;
    return true;
  }
  return false;
}

export function inspect(state, what) {
  const lines = {
    chart: 'The star chart: four symbols with numbers — the order the books must be pressed.',
    telescope: 'A brass telescope aimed at a slit in the dome. The night sky is beautiful and useless.',
    stardial: 'An orrery of tiny planets, ticking softly. Decoration, probably.',
    window: 'The arched window: moon, stars, and a long drop. No escape that way.',
    plaque: 'The plaque reads: “Set the dials as dawn arrives.” The order is carved beneath.',
    table: 'The alchemy table: mortar, scales, and the smell of crushed leaves.',
  };
  return result(true, lines[what] ?? 'Nothing special.', 'click');
}
