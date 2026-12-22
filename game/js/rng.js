// rng.js — seeded randomness and per-run puzzle generation: the star-chart
// book order, the moon-phase target, the safe code, the dawn-dial order
// and the five-star constellation for one escape attempt.

export const SYMBOLS = [
  { id: 'moon', glyph: '☾', name: 'Moon' },
  { id: 'star', glyph: '★', name: 'Star' },
  { id: 'sun', glyph: '☀', name: 'Sun' },
  { id: 'spark', glyph: '✦', name: 'Spark' },
];

export function symbolById(id) {
  return SYMBOLS.find((s) => s.id === id) ?? SYMBOLS[0];
}

// The eight moon phases the window dial can show. The star chart names
// tonight's phase; the dial must be turned to match before the mirror
// will hold potion light.
export const MOON_PHASES = [
  { glyph: '🌑', name: 'New Moon' },
  { glyph: '🌒', name: 'Waxing Crescent' },
  { glyph: '🌓', name: 'First Quarter' },
  { glyph: '🌔', name: 'Waxing Gibbous' },
  { glyph: '🌕', name: 'Full Moon' },
  { glyph: '🌖', name: 'Waning Gibbous' },
  { glyph: '🌗', name: 'Last Quarter' },
  { glyph: '🌘', name: 'Waning Crescent' },
];

export function moonPhaseAt(index) {
  return MOON_PHASES[((index % 8) + 8) % 8];
}

// mulberry32: a tiny deterministic PRNG so ?seed= reproduces a run exactly.
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(rand, items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Build one run's puzzles from a seed. The book order and the dial order
// are drawn independently so the second cannot be copied from the first;
// the shelf display order differs from the click order. The moon dial
// starts two to five clicks away from tonight's phase.
export function generatePuzzles(seed) {
  const rand = mulberry32(seed);
  const ids = SYMBOLS.map((s) => s.id);
  const bookOrder = shuffled(rand, ids);
  let shelfOrder = shuffled(rand, ids);
  if (shelfOrder.join() === bookOrder.join()) {
    shelfOrder = [...shelfOrder.slice(1), shelfOrder[0]];
  }
  const moonTarget = Math.floor(rand() * 8);
  const moonStart = (moonTarget - (2 + Math.floor(rand() * 4)) + 8) % 8;
  let code = '';
  for (let i = 0; i < 4; i++) code += String(Math.floor(rand() * 10));
  const dialTarget = shuffled(rand, ids).slice(0, 3);
  let dialStart = dialTarget.map(() => ids[Math.floor(rand() * ids.length)]);
  if (dialStart.join() === dialTarget.join()) {
    dialStart = dialStart.map((id, i) => (i === 0 ? ids[(ids.indexOf(id) + 1) % ids.length] : id));
  }
  // Constellation: five named stars at seeded positions; the journal clue
  // lists the order to trace them in. Drawn last so earlier seed values
  // (book order, moon, code, dials) stay stable across versions.
  const starNames = shuffled(rand, STAR_NAMES).slice(0, 5);
  const slots = shuffled(rand, STAR_SLOTS);
  const constellationStars = starNames
    .map((name, i) => ({
      name,
      x: Math.round((slots[i].x + (rand() * 6 - 3)) * 10) / 10,
      y: Math.round((slots[i].y + (rand() * 8 - 4)) * 10) / 10,
    }))
    .sort((a, b) => a.x - b.x);
  return {
    bookOrder, shelfOrder, moonTarget, moonStart, code, dialTarget, dialStart,
    constellationOrder: starNames, constellationStars,
  };
}

// Bright stars the constellation panel can show; five are drawn per run.
export const STAR_NAMES = ['Vega', 'Altair', 'Deneb', 'Polaris', 'Sirius', 'Capella', 'Rigel', 'Arcturus'];

// Well-spread panel slots (percent coordinates) so stars never overlap;
// each run shuffles which star sits in which slot, with a little jitter.
const STAR_SLOTS = [
  { x: 14, y: 30 }, { x: 34, y: 68 }, { x: 52, y: 24 },
  { x: 70, y: 62 }, { x: 88, y: 32 },
];

export function nextSymbol(id) {
  const i = SYMBOLS.findIndex((s) => s.id === id);
  return SYMBOLS[(i + 1) % SYMBOLS.length].id;
}

export function nextMoonPhase(index) {
  return (index + 1) % 8;
}
