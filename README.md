# Midnight Escape — The Locked Observatory

Built for [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600) — a make.fun bounty

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/N0range1220/midnight-escape-observatory/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/N0range1220/midnight-escape-observatory/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An original escape-room game that runs fully offline in a desktop browser.
One moonlit observatory, seen in a single frame, has locked itself at
midnight. Your lantern holds 6:00 of light. Three locks bar the door, and
every clue sits in plain sight beside its lock: a star chart over four
symbol books, a potion that wakes a dark mirror, a safe keypad, and a
crystal door with three dawn dials. The book order, the safe code and the
dial order are re-drawn every run, so no two escapes play the same. All art
is inline SVG and CSS; all sound is synthesized with WebAudio — no image or
audio files, no network requests.

Entry for the make.fun bounty **"Make the best escape room game"**
(`best-escape-room-game-20261221-1600`).

## How to play

- **Start:** click **Start Escape** (or press Enter). The HUD always shows
  your current objective and next step, the three locks' progress, and the
  lantern timer. Click the labelled hotspots to investigate.
- **Lock 1 — The Star-Chart Books (left):** read the numbered order on the
  star chart, then press the four symbol books in that order. A correct
  book tilts; a wrong one resets the shelf (−5s). Finish the order and a
  hidden drawer opens — take the **Brass Key**.
- **Lock 2 — Potion & Safe (middle and right):** select the Brass Key and
  click the locked cabinet. Take the **Empty Flask** and **Moon Herb**,
  then combine them (select one, click the other) into a **Glowing
  Potion**. Use the potion on the dark mirror: it reveals a four-digit
  code. Click the safe, enter the code on the keypad (mouse or number
  keys), and take the **Dawn Crystal**. A wrong code is rejected (−5s).
- **Lock 3 — The Crystal Door (right):** select the Dawn Crystal and click
  the door's crystal slot. Turn the three dials (click to cycle symbols)
  to the order carved on the dawn plaque, then pull the lever. The lever
  refuses without the crystal or with wrong dials, and says why (−5s).
- **Inventory:** click an item to select it, then click where to use it;
  select one item and click a second to combine them. Picked-up items
  disappear from the room; solved traces (tilted books, open drawer, lit
  mirror, open safe) stay visible.
- **Hint:** the Hint button names your next step for −10s — and pulses
  once you have made no progress for 45 seconds. Press **H** for a hint,
  **M** to mute, **Esc** to close the keypad, **R** to restart after an
  ending.
- **Win / lose:** escape before the lantern dies for a dawn victory screen
  with your time, hints and an S–D grade; let the timer reach 0:00 and the
  lantern dies on a failure screen that recaps how far you got. Either way,
  Play Again deals fresh codes.

## Screenshots

`screenshots/` holds four real renders of the game in a browser:

1. `01-cover.jpg` — The one room mid-escape: Lock 1 checked, the Glowing
   Potion selected in the inventory, the mirror lit with the safe code, the
   tilted books and open drawer on the left, the cabinet and telescope in
   the middle, the safe and crystal door on the right, lantern at 4:12.
2. `02-title.jpg` — The title screen: moonlit observatory, the 6:00 lantern
   story, and three how-to cards (investigate, combine & use, beat the
   lantern).
3. `03-keypad.jpg` — The safe keypad open with two digits entered, the
   mirror's glowing code still visible beside it.
4. `04-victory.jpg` — The dawn victory screen: A grade, 2:48 used, 3:12 of
   light left, one hint, and the recap of how the three locks fell.

## Repository layout

```
main.ts                  entry program: copies game/ + screenshots/ to the
                         output dir and writes dossier.json (Node 22)
vendor/makefun-game.ts   the kit's dossier library, unchanged
game/
  index.html             page shell: HUD, the one-room scene, inventory bar,
                         keypad overlay and screen overlay
  style.css              stone, brass and moonlight styling; readable labels
  js/rng.js              seeded RNG; per-run book order, code, dial order
  js/state.js            game state, inventory model, objectives, grades
  js/puzzles.js          the three locks' rules: books, combine, mirror,
                         keypad, dials, lever, hints, timer
  js/audio.js            WebAudio synthesis for every click and chime
  js/scene.js            room rendering and solved traces left in place
  js/ui.js               HUD, inventory bar, keypad, title/win/fail screens
  js/game.js             input wiring, lantern timer, staged ?shot= scenes
screenshots/             four screenshots of the game
LICENSE                  MIT
```

## Run it locally

The game is static files with no build step and no network requests.
Serve `game/` with any static server and open it in a desktop browser:

```
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Add `?seed=7` for a reproducible run (same codes every load). To hand the
entry in locally (writes `out/game`, `out/screenshots` and
`out/dossier.json`):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Staged screenshot scenes are built in for reproducible captures:
`?shot=cover`, `?shot=title`, `?shot=keypad`, `?shot=victory` (plus
`?shot=fail`), each with `&seed=7`.
