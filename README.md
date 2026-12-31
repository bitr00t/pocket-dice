# Pocket Dice

A small dice app for tabletop role-playing games, board games and Magic. It
installs on Android from the browser, runs full screen and works without a
connection.

| Tab | What it does |
| --- | --- |
| **General** | Any mix of d4, d6, d8, d10, d10-0, d12 and d20 (up to 30) with a bonus, coin flips, score counter for 2 to 6 players |
| **D&D** | d20 with advantage, disadvantage and modifier, ability scores (4d6, drop lowest) |
| **Shadowrun** | Dice pool with hits, glitches and the Rule of Six (5th and 6th edition) |
| **DSA** | Skill check on three attributes with quality level (5th edition) |
| **Cthulhu** | Percentile roll with bonus and penalty dice and success level (7th edition) |
| **Magic** | Life counter for 2 to 6 players, coin flips with Krark's Thumb and "until I lose" |

The pencil at the top opens a notepad. Each tab has its own.

d10-0 shows 00 to 90. Roll it with a d10 and the total is 1 to 100.

The app has a light and a dark theme and remembers all settings, notes, life
totals and scores on the device. Counters keep the screen on. The roll animation is skipped
if Android's animations are off.

## Install on Android

1. Open the published page in Chrome.
2. Tap the menu (⋮), then **Add to Home screen**, then **Install**.

## Development

React, TypeScript and Vite. Requires Node.js 22.12 or newer.

```
npm install
npm run dev      # local server
npm run lint
npm test
npm run build    # type check and production build in dist/
```

Every push to `main` is tested and published to GitHub Pages.

## How it works

| Path | Purpose |
| --- | --- |
| `src/dice/kinds.ts` | Shape, values and colors of each die |
| `src/dice/polyhedron.ts` | Finds the faces of a solid from its corners and numbers them |
| `src/dice/roll.ts` | Random numbers and how dice land on the table |
| `src/dice/render.ts` | Draws the dice on a 2D canvas, no 3D library needed |
| `src/rules/` | What a roll means in each game, free of any interface code |
| `src/screens/` | One screen for each tab |
| `src/components/` | Table, tray and form fields |

A roll is decided by `crypto.getRandomValues` with rejection sampling, so every
face is equally likely. The animation only plays towards that result.
