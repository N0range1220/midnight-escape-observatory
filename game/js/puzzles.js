// puzzles.js — the three locks' rules plus the room's supporting systems:
// the moon-phase dial, the five-star constellation, the clue journal,
// three hidden Star-Notes, twelve badges, two item combinations and the
// examinable lore hotspots. Each action returns { ok, message, sound }
// and mutates the state.

import { moonPhaseAt, nextMoonPhase, nextSymbol, symbolById } from './rng.js';
import {
  HINT_COST, MISTAKE_COST, TIME_TOTAL, addItem, addJournal, awardBadge,
  hasItem, hasJournal, noteProgress, notesCount, removeItem,
} from './state.js';

function result(ok, message, sound) {
  return { ok, message, sound };
}

function applyPenalty(state, seconds) {
  state.mistakes += 1;
  state.timeLeft = Math.max(1, state.timeLeft - seconds);
}

function bookOrderText(state) {
  return state.puzzles.bookOrder.map((id, i) => {
    const s = symbolById(id);
    return `${i + 1} ${s.glyph} ${s.name}`;
  }).join(' · ');
}

function dialOrderText(state) {
  return state.puzzles.dialTarget.map((id) => {
    const s = symbolById(id);
    return `${s.glyph} ${s.name}`;
  }).join(' · ');
}

export function constellationOrderText(state) {
  return state.puzzles.constellationOrder.map((n, i) => `${i + 1} ${n}`).join(' → ');
}

// Reading the chart records the book order, tonight's moon phase and the
// constellation tracing order.
function recordChartClues(state) {
  addJournal(state, 'chart', '★ Star Chart — book order', `Press the books in this order: ${bookOrderText(state)}.`);
  const target = moonPhaseAt(state.puzzles.moonTarget);
  addJournal(state, 'moonTarget', '☾ Tonight’s moon', `The chart marks tonight as ${target.glyph} ${target.name}. Set the window Moon Dial to match, or the mirror stays dark.`);
  addJournal(state, 'constellationClue', '✦ Constellation — tracing order', `Trace the framed star map in this order: ${constellationOrderText(state)}. A wrong star resets the tracing (no lantern penalty); completing it restores +20s of lantern light.`);
  awardBadge(state, 'starReader');
}

// ---- constellation mini-puzzle: trace five named stars in clue order ----

export const CONSTELLATION_REWARD = 20;

export function openConstellation(state) {
  if (!hasJournal(state, 'constellationClue')) recordChartClues(state);
  state.constellationOpen = true;
  if (state.constellationSolved) {
    return result(true, 'The traced constellation glows on the star map, five stars joined in gold.', 'star');
  }
  return result(true, `Trace the stars in the journal's order: ${constellationOrderText(state)}. A wrong star resets the tracing — no lantern penalty.`, 'click');
}

export function closeConstellation(state) {
  state.constellationOpen = false;
  return result(true, state.constellationSolved
    ? 'You step back from the glowing star map.'
    : 'You step back from the star map. The tracing order stays in your journal (J).', 'click');
}

export function clickConstellationStar(state, name) {
  if (state.constellationSolved) {
    return result(true, `${name} shines in the completed constellation.`, 'star');
  }
  const expected = state.puzzles.constellationOrder[state.constellationProgress];
  if (name !== expected) {
    state.constellationProgress = 0;
    state.constellationResets += 1;
    return result(false, `Wrong star — the tracing fades and resets (no lantern penalty). Begin again with ${state.puzzles.constellationOrder[0]}.`, 'fail');
  }
  state.constellationProgress += 1;
  noteProgress(state);
  if (state.constellationProgress >= 5) {
    state.constellationSolved = true;
    const before = state.timeLeft;
    state.timeLeft = Math.min(TIME_TOTAL, state.timeLeft + CONSTELLATION_REWARD);
    const gained = Math.round(state.timeLeft - before);
    state.constellationReward = gained;
    awardBadge(state, 'constellation');
    addJournal(state, 'constellationSolved', '🌌 Constellation traced', `Five stars joined in order (${state.puzzles.constellationOrder.join(' → ')}). Starlight steadied the lantern: +${gained}s.`);
    state.trail.push('Traced the five-star constellation — starlight restored lantern light.');
    return result(true, `The five stars join in a line of gold! Starlight steadies your lantern (+${gained}s).`, 'constellation');
  }
  return result(true, `${name} lights up — ${state.constellationProgress} of 5 traced. Next: ${state.puzzles.constellationOrder[state.constellationProgress]}.`, 'star');
}

// ---- Lock 1: the star-chart books ----

export function pressBook(state, symbolId) {
  if (state.booksDone) return result(true, 'The four books rest tilted. The drawer is already open.', 'click');
  if (!hasJournal(state, 'chart')) recordChartClues(state);
  const expected = state.puzzles.bookOrder[state.bookProgress];
  if (symbolId === expected) {
    state.bookProgress += 1;
    noteProgress(state);
    if (state.bookProgress >= 4) {
      state.booksDone = true;
      state.drawerOpen = true;
      awardBadge(state, 'firstLock');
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

// ---- Lock 2: cabinet, potion, moon dial, mirror, safe ----

export function clickCabinet(state) {
  if (state.cabinetUnlocked) return result(true, 'The cabinet stands open: an Empty Flask and a sprig of Moon Herb.', 'click');
  if (state.selected === 'brassKey') {
    state.cabinetUnlocked = true;
    noteProgress(state);
    addJournal(state, 'cabinet', '⚗ Alchemy cabinet', 'Flask + Moon Herb brews a Glowing Potion. The Star Lens waits on the alchemy table.');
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

export function pickupLens(state) {
  if (state.lensTaken) return result(true, 'The Star Lens is already in your hands.', 'click');
  state.lensTaken = true;
  addItem(state, 'lens');
  noteProgress(state);
  addJournal(state, 'lens', '🔍 Star Lens', 'Ground to focus dawn light. Seat the Dawn Crystal in it (combine) before the door slot will accept it.');
  return result(true, 'You take the Star Lens from the alchemy table. Dawn light bends through it in a bright thread.', 'pickup');
}

// Two recipes: flask + herb brews the potion; crystal + lens focuses the
// crystal for the door slot.
export function isRecipe(a, b) {
  const pair = [a, b].sort().join('+');
  return pair === 'flask+herb' || pair === 'crystal+lens';
}

export function combineItems(state, a, b) {
  const pair = [a, b].sort().join('+');
  if (pair === 'flask+herb') {
    removeItem(state, 'flask');
    removeItem(state, 'herb');
    addItem(state, 'potion');
    state.potionMade = true;
    state.selected = 'potion';
    awardBadge(state, 'alchemist');
    addJournal(state, 'potion', '✨ Glowing Potion', 'Bottled moonlight. It wakes dark glass — but only under tonight’s true moon phase.');
    noteProgress(state);
    state.trail.push('Brewed the Glowing Potion from flask and Moon Herb.');
    return result(true, 'The herb dissolves in a swirl of blue sparks — a Glowing Potion! It is selected and ready.', 'combine');
  }
  if (pair === 'crystal+lens') {
    removeItem(state, 'crystal');
    removeItem(state, 'lens');
    addItem(state, 'focusedCrystal');
    state.focusedMade = true;
    state.selected = 'focusedCrystal';
    addJournal(state, 'focused', '🔆 Focused Crystal', 'The crystal seated in the Star Lens hums with gathered dawn. The door slot will take it now.');
    noteProgress(state);
    state.trail.push('Focused the Dawn Crystal in the Star Lens.');
    return result(true, 'The Dawn Crystal seats into the Star Lens with a chime — a Focused Crystal, bright as sunrise. It is selected.', 'combine');
  }
  return result(false, 'Those two do not combine. Think about what the room is asking for.', 'fail');
}

// The moon-phase mini-puzzle: each click turns the window dial one phase
// forward. Matching the chart's phase lets the mirror hold potion light.
export function rotateMoon(state) {
  if (!hasJournal(state, 'moonTarget')) recordChartClues(state);
  if (state.moonSolved) {
    const target = moonPhaseAt(state.puzzles.moonTarget);
    return result(true, `The Moon Dial rests at ${target.glyph} ${target.name} — true moonlight floods the room.`, 'moon');
  }
  state.moonPhase = nextMoonPhase(state.moonPhase);
  const current = moonPhaseAt(state.moonPhase);
  const target = moonPhaseAt(state.puzzles.moonTarget);
  if (state.moonPhase === state.puzzles.moonTarget) {
    state.moonSolved = true;
    awardBadge(state, 'moonKeeper');
    noteProgress(state);
    addJournal(state, 'moonAligned', '☾ Moon aligned', `Dial set to ${target.glyph} ${target.name}. True moonlight now reaches the dark mirror.`);
    state.trail.push(`Aligned the Moon Dial to ${target.name} — true moonlight reached the mirror.`);
    return result(true, `The dial clicks home: ${target.glyph} ${target.name}. Moonlight pours through the window and the mirror seems to breathe.`, 'moon');
  }
  return result(true, `The Moon Dial turns to ${current.glyph} ${current.name}. Tonight's chart phase is ${target.glyph} ${target.name} — keep turning.`, 'dial');
}

export function clickMirror(state) {
  if (state.mirrorLit) {
    return result(true, `The mirror still glows with the safe code: ${state.puzzles.code}. (Saved in your journal — press J.)`, 'reveal');
  }
  if (state.selected === 'potion') {
    if (!state.moonSolved) {
      const target = moonPhaseAt(state.puzzles.moonTarget);
      return result(false, `The potion light slides off the dark glass. The mirror needs true moonlight — turn the window Moon Dial to ${target.glyph} ${target.name} first.`, 'fail');
    }
    state.mirrorLit = true;
    noteProgress(state);
    addJournal(state, 'mirrorCode', '🪞 Mirror code', `The mirror burned four digits through the gloom: ${state.puzzles.code}. That is the safe code.`);
    state.trail.push(`Poured potion light over the mirror under the true moon — code ${state.puzzles.code} revealed.`);
    return result(true, `You anoint the dark mirror with potion light. Four digits burn through the gloom: ${state.puzzles.code}. That must be the safe code!`, 'reveal');
  }
  if (hasItem(state, 'potion')) return result(false, 'The mirror is pitch dark. Select the Glowing Potion, then use it on the mirror.', 'fail');
  return result(false, 'A tall mirror, black as deep water. Something bright might wake it — under the right moon.', 'click');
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
    awardBadge(state, 'codebreaker');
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
  return result(true, 'You lift the Dawn Crystal. It hums against your palm — it will need the Star Lens to focus it.', 'pickup');
}

// ---- Lock 3: the crystal door ----

export function insertCrystal(state) {
  if (state.crystalInserted) return result(true, 'The Focused Crystal already glows in its slot.', 'click');
  if (state.selected === 'focusedCrystal') {
    state.crystalInserted = true;
    removeItem(state, 'focusedCrystal');
    noteProgress(state);
    state.trail.push('Set the Focused Crystal into the door slot.');
    return result(true, 'The Focused Crystal seats with a chime and lights the dials. Now match the plaque order.', 'reveal');
  }
  if (state.selected === 'crystal' || hasItem(state, 'crystal')) {
    return result(false, 'The bare crystal rattles in the slot — too dim alone. Focus it with the Star Lens first (select the Crystal, click the Lens).', 'fail');
  }
  if (hasItem(state, 'focusedCrystal')) return result(false, 'Select the Focused Crystal, then click the slot.', 'fail');
  return result(false, 'An empty crystal-shaped slot. The safe probably held what fits here.', 'fail');
}

export function cycleDial(state, index) {
  if (!hasJournal(state, 'dialOrder')) {
    addJournal(state, 'dialOrder', '☀ Dawn plaque — dial order', `Set the three door dials to: ${dialOrderText(state)}, then pull the lever.`);
  }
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
    return result(false, `The lever grinds and refuses (−${MISTAKE_COST}s). The door needs the Focused Crystal in its slot first.`, 'fail');
  }
  if (!dialsMatch(state)) {
    const right = state.dials.filter((d, i) => d === state.puzzles.dialTarget[i]).length;
    applyPenalty(state, MISTAKE_COST);
    return result(false, `The door shudders but stays shut (−${MISTAKE_COST}s). ${right} of 3 dials match the plaque — check the order above the door.`, 'fail');
  }
  state.doorOpen = true;
  state.phase = 'won';
  if (state.hintsUsed === 0) awardBadge(state, 'noHints');
  if (state.mistakes === 0) awardBadge(state, 'perfectHands');
  if (state.timeLeft >= 150) awardBadge(state, 'speedRunner');
  state.trail.push('Lock 3: focused crystal set, dials matched, lever pulled — the door opened.');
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
    state.journalOpen = false;
    state.constellationOpen = false;
    return true;
  }
  return false;
}

// ---- examinable hotspots: lore, journal entries and Star-Notes ----

const STAR_NOTES = {
  telescope: {
    title: '⭐ Star-Note I — the telescope log',
    text: '“Day 41: the door listens for dawn, not force. Focus the light, then let the dials speak.” — found at the telescope.',
    message: 'Tucked in the telescope log: a Star-Note! “The door listens for dawn, not force. Focus the light, then let the dials speak.” (Note 1 of 3)',
  },
  globe: {
    title: '⭐ Star-Note II — inside the star globe',
    text: '“The mirror is a liar in false moonlight. True phase, true digits.” — found in the star globe.',
    message: 'The star globe clicks open: a Star-Note! “The mirror is a liar in false moonlight. True phase, true digits.” (Note 2 of 3)',
  },
  portrait: {
    title: '⭐ Star-Note III — behind the portrait',
    text: '“I hid my notes where eyes linger: the glass, the globe, my own face. Keeper of dawn, keep them.” — behind the portrait.',
    message: 'Behind the alchemist’s portrait: a Star-Note! “I hid my notes where eyes linger: the glass, the globe, my own face.” (Note 3 of 3)',
  },
};

function collectNote(state, spot) {
  if (state.notes[spot]) return null;
  state.notes[spot] = true;
  const note = STAR_NOTES[spot];
  addJournal(state, `note-${spot}`, note.title, note.text);
  noteProgress(state);
  if (notesCount(state) === 3) awardBadge(state, 'dawnKeeper');
  return note.message;
}

const CURIOUS_SPOTS = ['clock', 'rug', 'candles', 'plant'];

export function inspect(state, what) {
  if (CURIOUS_SPOTS.includes(what)) {
    state.examined[what] = true;
    if (CURIOUS_SPOTS.every((spot) => state.examined[spot])) awardBadge(state, 'curiousEye');
  }
  switch (what) {
    case 'chart': {
      recordChartClues(state);
      const target = moonPhaseAt(state.puzzles.moonTarget);
      return result(true, `The star chart: press ${bookOrderText(state)}. Tonight's moon: ${target.glyph} ${target.name}. Constellation order: ${constellationOrderText(state)}. All saved in your journal (J).`, 'click');
    }
    case 'plaque': {
      addJournal(state, 'dialOrder', '☀ Dawn plaque — dial order', `Set the three door dials to: ${dialOrderText(state)}, then pull the lever.`);
      return result(true, `The plaque reads: “Set the dials as dawn arrives” — ${dialOrderText(state)}. Saved to your journal.`, 'click');
    }
    case 'telescope': {
      const found = collectNote(state, 'telescope');
      if (found) return result(true, found, 'reveal');
      return result(true, 'A brass telescope aimed at a slit in the dome. The night sky is beautiful and useless — the log beneath it was the treasure.', 'click');
    }
    case 'globe': {
      const found = collectNote(state, 'globe');
      if (found) return result(true, found, 'reveal');
      return result(true, 'A star globe of tiny brass planets, ticking softly. Its hidden drawer hangs open and empty now.', 'click');
    }
    case 'portrait': {
      const found = collectNote(state, 'portrait');
      if (found) return result(true, found, 'reveal');
      return result(true, 'The alchemist glares down from her portrait, one eyebrow raised — as if she knows you found her hiding place.', 'click');
    }
    case 'clock': {
      addJournal(state, 'clock', '🕰 The stopped clock', 'The wall clock stopped at midnight, hands frozen at twelve. “Time here is lantern-light, not clock-light.”');
      return result(true, 'The wall clock stopped at midnight. Its pendulum is still — your lantern is the only clock that matters now.', 'click');
    }
    case 'rug': {
      addJournal(state, 'rug', '✦ The star rug', 'Constellations are woven into the rug: moon, star, sun, spark. Pretty — but the plaque above the door holds the true dial order.');
      return result(true, 'A deep rug woven with constellations. Moon, star, sun, spark — decoration, or a decoy for the dials?', 'click');
    }
    case 'candles': {
      addJournal(state, 'candles', '🕯 Candle stand', 'Cold candles, long unlit. The alchemist trusted lanterns and moonlight, never open flame near her herbs.');
      return result(true, 'A stand of cold, unlit candles. No matches anywhere — the lantern will have to do.', 'click');
    }
    case 'plant': {
      addJournal(state, 'plant', '🪴 The moon plant', 'A potted moon plant, kin to the cabinet herb. Its leaves lean toward the window, drinking the moonlight.');
      return result(true, 'A potted moon plant leaning toward the window. Its leaves glow the same faint blue as the Moon Herb.', 'click');
    }
    case 'table': {
      addJournal(state, 'table', '⚗ Alchemy table', 'Mortar, scales, and the smell of crushed leaves. The Star Lens rests here, ground to focus dawn light.');
      return result(true, state.lensTaken
        ? 'The alchemy table: mortar, scales, and the smell of crushed leaves.'
        : 'The alchemy table: mortar, scales… and a Star Lens resting beside them. Take it — dawn light needs focusing.', 'click');
    }
    case 'window': {
      const target = moonPhaseAt(state.puzzles.moonTarget);
      const current = moonPhaseAt(state.moonPhase);
      return result(true, state.moonSolved
        ? `Through the arched window: ${target.glyph} ${target.name}, exactly as the chart promised.`
        : `Through the arched window the dial shows ${current.glyph} ${current.name}. The chart wants ${target.glyph} ${target.name} — click the Moon Dial to turn it.`, 'click');
    }
    default:
      return result(true, 'Nothing special.', 'click');
  }
}
