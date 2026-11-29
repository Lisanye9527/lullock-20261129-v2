# Lullock — a bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Lisanye9527/lullock-20261129-v2/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Lisanye9527/lullock-20261129-v2/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A slow, original bedtime puzzle for the [make.fun bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95). One session, one quiet arc: turn a glowing crescent into the gap of each of three slowly rotating moon rings. Every ring you settle lets the room grow a little darker and the lullaby a little quieter. When the third ring settles, the game closes with three slow breaths — in for 4 seconds, out for 6 — and a good night.

No score. No timer. No fail state. No fast action.

## How to play

- **Turn the crescent:** drag around the centre of the rings, or use the ← → arrow keys.
- **Settle it:** when the crescent sits over a ring's gap it brightens — press Space, Enter, or click to settle it.
- **Breathe:** after the third ring, follow the circle — breathe in as it grows, out as it shrinks, three times.
- **Sound:** a soft synthesized lullaby (WebAudio, no audio files). The ♪ button, or the M key, mutes it. Sound starts on your first click or key press.
- **Again:** press R on the goodnight screen to drift again.

## How to open the game

The game is plain static files and runs offline in desktop Chrome — no install, no network:

- **Double-click:** open `game/index.html` in your browser, or
- **Local server:** run `node serve.ts` in this folder, then open http://localhost:8080

## Layout

- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` — the page: one canvas, one mute button, one screen-reader status line.
- `game/src/main.js` — the session: title → three rings → breathing → goodnight, plus input and screenshot poses (`?shot=start|play|end&seed=1`).
- `game/src/puzzle.js` — the rings: drift, the turning piece, alignment, settling.
- `game/src/render.js` — the night: sky, stars, moon, rings, breathing circle, and the dimming veil.
- `game/src/audio.js` — the lullaby: a slow WebAudio pad and music-box notes, quieted ring by ring.
- `game/src/config.js` — every tuning number in one place.
- `shots.json` — the three screenshot poses used for `screenshots/`.
- `vendor/makefun-game.ts` — the make.fun dossier library, vendored from the competition kit.
