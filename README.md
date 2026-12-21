# Midnight Escape — The Locked Observatory

Built for [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600) — a make.fun bounty

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/N0range1220/midnight-escape-observatory/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/N0range1220/midnight-escape-observatory/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An original escape-room game that runs fully offline in a desktop browser.
One moonlit observatory, seen in a single frame, has locked itself at
midnight. Your lantern holds 6:00 of light. Three locks bar the door, and
every clue sits in plain sight beside its lock: a star chart over four
symbol books, a moon-phase dial at the window, a potion that wakes a dark
mirror, a safe keypad, and a crystal door with three dawn dials. The book
order, tonight's moon phase, the safe code and the dial order are re-drawn
every run, so no two escapes play the same. All art is inline SVG and CSS;
all sound is synthesized with WebAudio — no image or audio files, no
network requests.

Entry for the make.fun bounty **"Make the best escape room game"**
(`best-escape-room-game-20261221-1600`).

## Features

- **One room, one frame, 22 labelled hotspots** (27 clickable controls
  counting the 4 books and 3 dials): star chart, symbol books, hidden
  drawer, portrait, wall clock, candle stand, moon dial, star globe,
  locked cabinet, flask, moon herb, alchemy table, star lens, telescope,
  star rug, dark mirror, safe keypad, moon plant, dawn plaque, door
  dials, crystal slot and lever — every one answers a click with readable
  feedback or lore.
- **3 locks, 6 puzzle steps:** star-chart book order → brass key → alchemy
  cabinet → potion combine → moon-phase alignment → mirror code → safe
  keypad → crystal + lens focus → dawn dials → lever.
- **Clue journal:** discoveries (book order, tonight's moon, mirror code,
  dial order, item lore, star-notes) are recorded automatically and can
  be re-read any time with the Journal button or the **J** key — the
  mirror code is never lost.
- **Moon-phase mini-puzzle:** the star chart names tonight's phase (8
  phases); turn the window Moon Dial to match, or the mirror refuses the
  potion's light.
- **2 item combinations:** Empty Flask + Moon Herb brews the Glowing
  Potion; Dawn Crystal + Star Lens makes the Focused Crystal the door
  slot accepts. 7 inventory items in a 6-slot bar.
- **3 hidden Star-Notes** at the telescope, star globe and portrait,
  each with its own lore text in the journal.
- **8 achievement badges** — First Lock, Star Reader, Alchemist,
  Codebreaker, No Hints, Perfect Hands, Speed Runner, Dawn Keeper —
  shown earned/unearned in the HUD strip and in full on the victory
  screen.
- **3 graded endings:** Gold Dawn (≥2:30 light left, no hints, ≤1
  mistake, all 3 Star-Notes), Silver Dawn (≥1:30 left, ≤1 hint, ≤3
  mistakes, ≥2 notes) and Dawn Escape (any win), plus an S–D grade. The
  victory screen recaps tier, stats, badges and journal clues.
- **HUD feature strip** with honest live counts: locks x/3, clues found,
  Star-Notes x/3, badges x/8 with icons, and the moon dial's phase.
- **6:00 lantern timer,** objective banner with next step, hints (−10s,
  pulsing when stalled), mistake penalties (−5s), solved traces left in
  the room, seeded runs (`?seed=`), keyboard support (digits, J, H, M,
  Esc, R), WebAudio sound, zero network requests.

## How to play

- **Start:** click **Start Escape** (or press Enter). The HUD always shows
  your current objective and next step, the three locks' progress, the
  feature strip and the lantern timer. Click the labelled hotspots to
  investigate; press **J** to read your clue journal.
- **Lock 1 — The Star-Chart Books (left):** read the numbered order on the
  star chart, then press the four symbol books in that order. A correct
  book tilts; a wrong one resets the shelf (−5s). Finish the order and a
  hidden drawer opens — take the **Brass Key**.
- **Lock 2 — Moon, Potion & Safe (middle and right):** select the Brass
  Key and click the locked cabinet. Take the **Empty Flask** and **Moon
  Herb**, then combine them (select one, click the other) into a
  **Glowing Potion**. Turn the **Moon Dial** at the window to the phase
  the star chart names for tonight — the mirror only holds potion light
  under the true moon. Use the potion on the dark mirror: it reveals a
  four-digit code (saved to your journal). Click the safe, enter the code
  on the keypad (mouse or number keys), and take the **Dawn Crystal**. A
  wrong code is rejected (−5s).
- **Lock 3 — The Crystal Door (right):** take the **Star Lens** from the
  alchemy table and combine it with the Dawn Crystal into a **Focused
  Crystal** — the bare crystal is too dim for the slot. Select the
  Focused Crystal and click the door's crystal slot. Turn the three
  dials (click to cycle symbols) to the order carved on the dawn plaque,
  then pull the lever. The lever refuses without the crystal or with
  wrong dials, and says why (−5s).
- **Star-Notes & badges:** examine the telescope, star globe and portrait
  to find the 3 hidden Star-Notes. Badges reward reading the chart,
  brewing, codebreaking, a hint-free run, a mistake-free run, a fast
  escape and a complete note collection — watch them light up in the HUD
  strip.
- **Inventory:** click an item to select it, then click where to use it;
  select one item and click a second to combine them. Picked-up items
  disappear from the room; solved traces (tilted books, open drawer,
  aligned moon dial, lit mirror, open safe) stay visible.
- **Hint:** the Hint button names your next step for −10s — and pulses
  once you have made no progress for 45 seconds. Press **H** for a hint,
  **J** for the journal, **M** to mute, **Esc** to close the keypad or
  journal, **R** to restart after an ending.
- **Win / lose:** escape before the lantern dies for a graded dawn ending
  (Gold Dawn, Silver Dawn or Dawn Escape) with your time, hints,
  mistakes, Star-Notes, badges and journal recap; let the timer reach
  0:00 and the lantern dies on a failure screen that recaps how far you
  got. Either way, Play Again deals fresh codes.

## Screenshots

`screenshots/` holds four real renders of the game in a browser:

1. `01-cover.jpg` — The one room mid-escape: clue journal open (Star-Notes,
   moon aligned, mirror code 5721), Lock 1 checked, feature strip showing
   Clues 9 · Notes 2/3 · Badges 3/8, the mirror lit with the safe code,
   Glowing Potion selected in the inventory, lantern at 4:12.
2. `02-keypad.jpg` — The safe keypad open with two digits entered, the
   mirror's glowing code 5721 and the open journal both visible beside it.
3. `03-moon.jpg` — The moon-phase puzzle mid-alignment: the Moon Dial one
   click from tonight's Waxing Gibbous, cabinet open, potion in hand, the
   journal showing tonight's moon clue, lantern at 4:48.
4. `04-victory.jpg` — The Gold Dawn victory screen: 2:48 used, 3:12 of
   light left, 0 hints / 0 mistakes, Star-Notes 3/3, all 8 badges earned,
   and the journal recap of the clues that mattered.

## Repository layout

```
main.ts                  entry program: copies game/ + screenshots/ to the
                         output dir and writes dossier.json (Node 22)
vendor/makefun-game.ts   the kit's dossier library, unchanged
game/
  index.html             page shell: HUD + feature strip, the one-room
                         scene with 22 hotspots, journal panel, keypad
  style.css              stone, brass and moonlight styling; readable labels
  js/rng.js              seeded RNG; per-run book order, moon phase, code,
                         dial order
  js/state.js            game state, inventory, journal, Star-Notes,
                         badges, objectives, grades, ending tiers
  js/puzzles.js          the three locks' rules: books, moon dial, two
                         combines, mirror, keypad, dials, lever, lore
                         hotspots, hints, timer
  js/audio.js            WebAudio synthesis for every click and chime
  js/scene.js            room rendering and solved traces left in place
  js/ui.js               HUD, feature strip, journal panel, inventory,
                         keypad, title/win/fail screens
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
`?shot=cover`, `?shot=keypad`, `?shot=moon`, `?shot=victory` (plus
`?shot=title` and `?shot=fail`), each with `&seed=7`.
