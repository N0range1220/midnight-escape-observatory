// scene.js — the room's rendering: the star chart, books, drawer, cabinet,
// moon dial, constellation map, star-notes, mirror, safe and crystal
// door, with solved traces left visible in place.

import { moonPhaseAt, symbolById } from './rng.js';

const $ = (id) => document.getElementById(id);

export function buildBooks(state, onBook) {
  const row = $('bookRow');
  row.innerHTML = '';
  for (const symId of state.puzzles.shelfOrder) {
    const sym = symbolById(symId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bookBtn';
    btn.dataset.sym = symId;
    btn.dataset.action = 'book';
    btn.setAttribute('aria-label', `${sym.name} book`);
    btn.innerHTML = `<span class="bookGlyph">${sym.glyph}</span><span class="bookName">${sym.name}</span><span class="bookStep"></span>`;
    btn.addEventListener('click', () => onBook(symId));
    row.appendChild(btn);
  }
}

function renderChart(state) {
  const cells = state.puzzles.bookOrder.map((id, i) => {
    const s = symbolById(id);
    return `<span><span class="step">${i + 1}</span> ${s.glyph} ${s.name}</span>`;
  });
  $('chartOrder').innerHTML = cells.join('');
  const target = moonPhaseAt(state.puzzles.moonTarget);
  $('chartMoon').innerHTML = `☾ Tonight: ${target.glyph} ${target.name}`;
  const names = state.puzzles.dialTarget.map((id) => symbolById(id).name).join(' · ');
  const glyphs = state.puzzles.dialTarget.map((id) => symbolById(id).glyph).join(' ');
  $('plaqueOrder').innerHTML = `${glyphs}<br><small style="font-size:13px;letter-spacing:0">${names}</small>`;
}

function renderBooks(state) {
  document.querySelectorAll('.bookBtn').forEach((btn) => {
    const id = btn.dataset.sym;
    const orderIndex = state.puzzles.bookOrder.indexOf(id);
    const tilted = state.booksDone || orderIndex < state.bookProgress;
    btn.classList.toggle('tilted', tilted);
    btn.querySelector('.bookStep').textContent = tilted ? `step ${orderIndex + 1} ✓` : '';
  });
}

function renderLeft(state) {
  const drawer = $('drawerBtn');
  drawer.classList.toggle('open', state.drawerOpen);
  drawer.classList.toggle('keyTaken', state.keyTaken);
  $('drawerChip').textContent = state.keyTaken ? 'Drawer — empty' : state.drawerOpen ? 'Drawer — take the key!' : 'Hidden Drawer';
  $('portraitBtn').classList.toggle('noteFound', state.notes.portrait);
  $('portraitChip').textContent = state.notes.portrait ? 'Portrait ⭐' : 'Portrait';
}

function renderMiddle(state) {
  const cabinet = $('cabinet');
  cabinet.classList.toggle('open', state.cabinetUnlocked);
  $('cabinetChip').textContent = state.cabinetUnlocked ? 'Cabinet — open' : 'Locked Cabinet';
  $('keyhole').textContent = state.cabinetUnlocked ? '🔓' : '🔒';
  $('flaskBtn').classList.toggle('taken', state.flaskTaken);
  $('herbBtn').classList.toggle('taken', state.herbTaken);
  $('lensBtn').classList.toggle('taken', state.lensTaken);
  // Moon dial: current phase glyph, target caption, glow when aligned.
  const current = moonPhaseAt(state.moonPhase);
  const target = moonPhaseAt(state.puzzles.moonTarget);
  $('moonGlyph').textContent = current.glyph;
  $('moonCaption').textContent = state.moonSolved ? `${target.name} ✓` : `→ ${target.glyph} ${target.name}`;
  $('moonDialBtn').classList.toggle('aligned', state.moonSolved);
  $('moonDialBtn').setAttribute('aria-label', `Moon Dial: now ${current.name}. Click to turn toward ${target.name}.`);
  $('windowGlow').classList.toggle('aligned', state.moonSolved);
  $('telescopeBtn').classList.toggle('noteFound', state.notes.telescope);
  $('telescopeChip').textContent = state.notes.telescope ? 'Telescope ⭐' : 'Telescope';
  $('globeBtn').classList.toggle('noteFound', state.notes.globe);
  $('globeChip').textContent = state.notes.globe ? 'Star Globe ⭐' : 'Star Globe';
  $('constellationBtn').classList.toggle('solved', state.constellationSolved);
  $('constellationChip').textContent = state.constellationSolved
    ? 'Constellation ✓'
    : state.constellationProgress > 0
      ? `Constellation ${state.constellationProgress}/5`
      : '✦ Constellation';
}

function renderRight(state) {
  const mirror = $('mirrorBtn');
  mirror.classList.toggle('lit', state.mirrorLit);
  $('mirrorCode').textContent = state.mirrorLit ? state.puzzles.code : '';
  $('mirrorChip').textContent = state.mirrorLit ? `Mirror — code ${state.puzzles.code}` : 'Dark Mirror';

  const safe = $('safeBtn');
  safe.classList.toggle('open', state.safeOpen);
  safe.classList.toggle('crystalTaken', state.crystalTaken);
  $('safeChip').textContent = state.crystalTaken ? 'Safe — empty' : state.safeOpen ? 'Safe — take the crystal!' : 'Safe — 4-digit keypad';

  document.querySelectorAll('.dialBtn').forEach((btn, i) => {
    const sym = symbolById(state.dials[i]);
    btn.textContent = sym.glyph;
    btn.setAttribute('aria-label', `Dial ${i + 1}: ${sym.name}. Click to turn.`);
    btn.classList.toggle('match', state.crystalInserted && state.dials[i] === state.puzzles.dialTarget[i]);
  });
  $('slotBtn').classList.toggle('filled', state.crystalInserted);
  $('slotDiamond').textContent = state.crystalInserted ? '🔆' : '◇';
  $('slotChip').textContent = state.crystalInserted ? 'Crystal Slot — glowing' : 'Crystal Slot';
  $('door').classList.toggle('open', state.doorOpen);
}

export function renderScene(state) {
  renderChart(state);
  renderBooks(state);
  renderLeft(state);
  renderMiddle(state);
  renderRight(state);
}
