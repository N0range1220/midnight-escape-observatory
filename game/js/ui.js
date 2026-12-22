// ui.js — the heads-up display: objective banner, lock progress, the
// feature strip (clues, Star-Notes, badges, moon phase), timer, clue
// journal panel, inventory bar, safe keypad overlay and the title /
// victory / failure screens.

import { moonPhaseAt } from './rng.js';
import {
  BADGES, ITEMS, TIME_TOTAL, badgesCount, cluesFound, endingTierFor,
  formatTime, gradeFor, locksSolved, notesCount, objectiveFor,
  secondsSinceProgress,
} from './state.js';

const $ = (id) => document.getElementById(id);

export function renderHud(state) {
  const obj = objectiveFor(state);
  $('objectiveTitle').textContent = state.phase === 'title' ? 'Midnight Escape — The Locked Observatory' : obj.title;
  $('objectiveNext').textContent = state.phase === 'title' ? 'Three locks, three Star-Notes, a constellation and twelve badges stand between you and the dawn.' : obj.next;
  const solved = [state.booksDone, state.safeOpen, state.doorOpen];
  [1, 2, 3].forEach((n) => {
    const chip = $(`chipLock${n}`);
    const names = { 1: 'Book Code', 2: 'Moon & Safe', 3: 'Crystal Door' };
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
  renderFeatureStrip(state);
}

// The honest counts strip: locks, journal clues, Star-Notes, badges with
// earned/unearned icons, and the moon dial's current phase.
export function renderFeatureStrip(state) {
  $('featLocks').textContent = `🔒 Locks ${locksSolved(state)}/3`;
  $('featClues').textContent = `📖 Clues ${cluesFound(state)}`;
  $('featNotes').textContent = `⭐ Notes ${notesCount(state)}/3`;
  $('featBadges').textContent = `🏅 Badges ${badgesCount(state)}/12`;
  const current = moonPhaseAt(state.moonPhase);
  const target = moonPhaseAt(state.puzzles.moonTarget);
  $('featMoon').textContent = state.moonSolved
    ? `☾ Moon ${target.glyph} ${target.name} ✓`
    : `☾ Moon ${current.glyph} → ${target.glyph} ${target.name}`;
  $('featMoon').classList.toggle('done', state.moonSolved);
  const icons = $('badgeIcons');
  icons.innerHTML = '';
  for (const badge of BADGES) {
    const span = document.createElement('span');
    const earned = state.badges.includes(badge.id);
    span.className = `badgeIcon${earned ? ' earned' : ''}`;
    span.textContent = badge.icon;
    span.title = earned ? `${badge.name} — earned` : `${badge.name} — ${badge.how}`;
    span.dataset.badge = badge.id;
    icons.appendChild(span);
  }
  $('journalBtn').textContent = state.journalOpen ? '📖 Journal ✕' : '📖 Journal (J)';
  $('journalBtn').classList.toggle('open', state.journalOpen);
}

export function renderJournal(state) {
  const panel = $('journalPanel');
  panel.hidden = !state.journalOpen;
  if (!state.journalOpen) return;
  $('journalCount').textContent = `${cluesFound(state)} clues · ⭐ ${notesCount(state)}/3 notes`;
  const list = $('journalEntries');
  if (state.journal.length === 0) {
    list.innerHTML = '<div class="journalEmpty">No clues yet. Inspect the star chart, the plaque and anything that glints — discoveries are written here automatically.</div>';
    return;
  }
  list.innerHTML = state.journal.map((e) => `
    <div class="journalEntry"><div class="journalTitle">${e.title}</div><div class="journalText">${e.text}</div></div>`).join('');
  list.scrollTop = list.scrollHeight; // newest clue in view
}

export function renderInventory(state, onItem) {
  const wrap = $('inventorySlots');
  wrap.innerHTML = '';
  const slots = 6;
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
  } else if (state.inventory.includes('crystal') && state.inventory.includes('lens') && !state.focusedMade) {
    help.textContent = 'Combine: select the Dawn Crystal, then click the Star Lens.';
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

function badgesGridHtml(state) {
  return BADGES.map((badge) => {
    const earned = state.badges.includes(badge.id);
    return `<div class="badgeCard${earned ? ' earned' : ''}" data-badge="${badge.id}">
      <div class="badgeCardIcon">${badge.icon}</div>
      <div class="badgeCardName">${badge.name}</div>
      <div class="badgeCardState">${earned ? 'Earned ✓' : badge.how}</div>
    </div>`;
  }).join('');
}

function journalRecapHtml(state) {
  if (state.journal.length === 0) return '<div class="journalEmpty">The journal stayed empty this time.</div>';
  // The victory recap shows the seven clues that mattered most, so the
  // whole screen fits without clipping; the full journal stays in game.
  const priority = ['chart', 'moonTarget', 'constellationSolved', 'mirrorCode', 'dialOrder', 'note-telescope', 'note-globe'];
  const picked = priority.map((id) => state.journal.find((e) => e.id === id)).filter(Boolean);
  const shown = (picked.length >= 4 ? picked : state.journal.slice(0, 7)).slice(0, 7);
  const more = state.journal.length - shown.length;
  const html = shown.map((e) => `<div class="journalEntry"><div class="journalTitle">${e.title}</div><div class="journalText">${e.text}</div></div>`).join('');
  return more > 0 ? `${html}<div class="journalMore">+ ${more} more clues in the full journal (J in game).</div>` : html;
}

// The constellation panel: five named stars over a night-sky field; the
// traced prefix is joined by a gold line. Star buttons are rebuilt each
// render so progress state is always exact.
export function renderConstellation(state, onStar) {
  const panel = $('constellationPanel');
  panel.hidden = !state.constellationOpen;
  if (!state.constellationOpen) return;
  const order = state.puzzles.constellationOrder;
  $('constellationClue').textContent = state.constellationSolved
    ? `Traced: ${order.join(' → ')} ✓ — starlight steadied your lantern.`
    : `Clue (journal): ${order.map((n, i) => `${i + 1} ${n}`).join(' → ')} · wrong star resets, no penalty · reward +20s`;
  $('constellationProgress').textContent = state.constellationSolved
    ? '★ ★ ★ ★ ★ 5/5'
    : `${'★ '.repeat(state.constellationProgress)}${'☆ '.repeat(5 - state.constellationProgress)}${state.constellationProgress}/5`;
  const sky = $('constellationSky');
  sky.querySelectorAll('.starBtn').forEach((el) => el.remove());
  const byName = Object.fromEntries(state.puzzles.constellationStars.map((s) => [s.name, s]));
  const traced = order.slice(0, state.constellationProgress);
  const points = traced.map((n) => `${byName[n].x * 5.6},${byName[n].y * 3}`).join(' ');
  $('constellationLine').setAttribute('points', points);
  for (const star of state.puzzles.constellationStars) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const idx = order.indexOf(star.name);
    const lit = state.constellationSolved || idx < state.constellationProgress;
    btn.className = `starBtn${lit ? ' lit' : ''}`;
    btn.dataset.star = star.name;
    btn.style.left = `${star.x}%`;
    btn.style.top = `${star.y}%`;
    btn.setAttribute('aria-label', `Star ${star.name}${lit ? ' (traced)' : ''}`);
    btn.innerHTML = `<span class="starDot">${lit ? '★' : '✦'}</span><span class="starName">${star.name}</span>`;
    btn.addEventListener('click', () => onStar(star.name));
    sky.appendChild(btn);
  }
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
      holds <b>6:00</b> of light. Three locks bar the door — and three hidden Star-Notes, a five-star
      constellation, twelve badges and three dawn endings reward a careful eye. Everything you need is in this one room.</p>
      <div class="howCards">
        <div class="howCard"><div class="howIcon">🔍</div><h2>Investigate</h2>
          <p>Click the 23 labelled hotspots. Clues are written into your journal (J) automatically: book order, moon phase, constellation order, mirror code, dial order.</p></div>
        <div class="howCard"><div class="howIcon">⚗</div><h2>Combine &amp; Align</h2>
          <p>Brew the potion, turn the Moon Dial to tonight's phase, trace the constellation for +20s of light, focus the crystal in the Star Lens.</p></div>
        <div class="howCard"><div class="howIcon">⏱</div><h2>Beat the Lantern</h2>
          <p>Wrong moves cost seconds. Stuck? The hint names your next step for −10s. Fast, hint-free, note-complete escapes earn the Gold Dawn.</p></div>
      </div>
      <button class="screenBtn" id="startBtn" type="button">▶ Start Escape</button>
      <div style="font-size:13px;color:#9aa7c9">Desktop · keyboard &amp; mouse · J journal · H hint · M mute · sound on for clicks and chimes</div>
    </div>`;
  $('startBtn').addEventListener('click', onStart);
}

export function showVictory(state, onAgain) {
  const overlay = $('screenOverlay');
  overlay.className = 'show';
  const used = TIME_TOTAL - state.timeLeft;
  const tier = endingTierFor(state);
  overlay.innerHTML = `
    <div class="screen win">
      <h1>☀ You Escaped!</h1>
      <div class="tierRow">
        <div class="tierBadge" data-tier="${tier.id}">${tier.icon} ${tier.name.toUpperCase()}</div>
        <div class="gradeBadge small">${gradeFor(state)}</div>
      </div>
      <div class="subtitle tierBlurb">${tier.blurb}</div>
      <div class="statCards">
        <div class="statCard"><div class="statLabel">TIME USED</div><div class="statValue">${formatTime(used)}</div></div>
        <div class="statCard"><div class="statLabel">LIGHT LEFT</div><div class="statValue">${formatTime(state.timeLeft)}</div></div>
        <div class="statCard"><div class="statLabel">HINTS / MISTAKES</div><div class="statValue">${state.hintsUsed} / ${state.mistakes}</div></div>
        <div class="statCard"><div class="statLabel">STAR-NOTES</div><div class="statValue">⭐ ${notesCount(state)}/3</div></div>
        <div class="statCard"><div class="statLabel">BADGES</div><div class="statValue">🏅 ${badgesCount(state)}/12</div></div>
      </div>
      <div class="winColumns">
        <div class="winCol">
          <div class="winColTitle">🏅 Badges — ${badgesCount(state)} of 12 earned</div>
          <div class="badgeGrid">${badgesGridHtml(state)}</div>
          <div class="winSystems">✦ Constellation ${state.constellationSolved ? `traced ✓ (+${state.constellationReward}s)` : `${state.constellationProgress}/5 traced`} · 📖 ${cluesFound(state)} journal clues · 🧭 Lore examined ${['clock', 'rug', 'candles', 'plant'].filter((s) => state.examined[s]).length}/4</div>
        </div>
        <div class="winCol">
          <div class="winColTitle">📖 Journal recap — ${cluesFound(state)} clues</div>
          <div class="journalRecap">${journalRecapHtml(state)}</div>
        </div>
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
        <div class="statCard"><div class="statLabel">CLUES FOUND</div><div class="statValue">📖 ${cluesFound(state)}</div></div>
        <div class="statCard"><div class="statLabel">STAR-NOTES</div><div class="statValue">⭐ ${notesCount(state)}/3</div></div>
        <div class="statCard"><div class="statLabel">BADGES</div><div class="statValue">🏅 ${badgesCount(state)}/12</div></div>
        <div class="statCard"><div class="statLabel">HINTS / MISTAKES</div><div class="statValue">${state.hintsUsed} / ${state.mistakes}</div></div>
      </div>
      <p class="recap">${recapHtml(state)}<br><b>Next try:</b> chart → books → key → cabinet → potion → moon dial → mirror → safe → crystal + lens → dials → lever. The codes change every run.</p>
      <button class="screenBtn" id="retryBtn" type="button">↻ Retry Escape</button>
    </div>`;
  $('retryBtn').addEventListener('click', onRetry);
}

export function hideScreen() {
  const overlay = $('screenOverlay');
  overlay.className = '';
  overlay.innerHTML = '';
}
