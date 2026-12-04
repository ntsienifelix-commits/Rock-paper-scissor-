# SlotRPS · Arcade Edition

A Rock Paper Scissors arcade game by **NEFELINT GAMES**. Beat the CPU by wiping out its health before it wipes out yours, without running out of coins. The whole game is drawn on a single HTML5 canvas, with plain JavaScript and no libraries.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell: the canvas and the name input |
| `style.css` | Layout and scaling of the canvas, styling of the name field |
| `java.js` | All game logic, drawing, sound and saving |

No images or audio files are needed. The avatars and hands are drawn in code, and the sound effects and music are generated with the Web Audio API.

## Running it

1. Keep the three files in one folder.
2. Open `index.html` in a modern browser (double-click, or drag it into the window).

No server or build step. Sound starts after your first click, which is a browser rule.

**Browser support:** the game uses `canvas.roundRect`, so it needs Chrome/Edge 99+, Safari 16+ or Firefox 112+.

## How to play

- Pick a character, enter your name and choose a bet (5, 10, 20 or 50), then press **Play**.
- Choose Rock, Paper or Scissors. Rock beats Scissors, Paper beats Rock, Scissors beats Paper.
- Win a round: the CPU loses health and you gain your bet in coins.
- Lose a round: you lose health and your bet in coins.
- Tie: nothing changes, but your streak resets.
- The game ends when someone reaches 0 health, or when you reach 0 coins.

### Controls

| Action | Input |
|---|---|
| Choose a move | Click a button, or press `1` `2` `3`, or `R` `P` `S` |
| Start a new game | `Enter` on the menu or game-over screen |
| Close a window | `Esc` |

### Rules at a glance

| Event | Effect |
|---|---|
| Normal win | CPU loses 20 health |
| Normal loss | You lose 15 health |
| Boss round (every 5th round) | Win deals 30, loss costs 25 |
| Critical hit (10% chance on a win or loss) | Damage doubled |
| Combo (3+ wins in a row) | Damage x1.5 and double coins on wins |
| Score | wins x 10 + coins left (+50 for a victory) |

## Features

- Loading screen, character select (Masked, Suit, Wildcat) and name entry
- Boss rounds, critical hits and win-streak combos
- Top 10 leaderboard (a top 5 is also shown on the game-over screen)
- 5 achievements: First Blood, On Fire, Boss Slayer, Victor, Bankrupt
- Daily bonus: claim once per day for +50 starting coins on your next game
- Windows for About, History, Leaderboard, Achievements, Settings and Credits
- Generated music and sound effects, plus a mute button
- Responsive canvas that scales to the screen, and sharper on high-DPI displays

## Settings

Open **Settings** from the menu to turn these on or off: sound effects, background music, boss rounds and critical hits. **Reset all data** erases scores, achievements and settings (it asks you to tap twice).

## Saved data

Progress is stored in your browser's `localStorage` under the key `slotrps2`: name, character, bet, best score, games and wins, leaderboard, achievements, daily bonus and settings. Clearing site data or switching browsers starts you fresh.

## Customising

Everything lives in `java.js`.

| To change | Look for |
|---|---|
| Bet amounts | `BETS` |
| Damage, combo and crit values | `resolve()` |
| Boss round frequency | `isBoss()` |
| Colours | the `C` object at the top |
| Window text (About, History, Credits) | the `TEXT` object |
| Achievements | the `ACH` object, plus `unlock(...)` calls |
| Sound effects | the `synth` object |
| Music chords and tempo | `PROG` and `musicTick()` |
| Characters | `CHARS` and the `avatar()` function |

To use your own audio files instead of generated sounds, replace the bodies of `sfx()` and `syncMusic()` with `Audio` elements pointing at your files.

## Credits

Game design and code: FELIX · NEFELINT GAMES
© 2026 FELIX NEFELINT GAMES. All rights reserved. SlotRPS v2.0 · Arcade Edition
