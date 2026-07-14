# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This is an unimplemented Arkanoid/Breakout game. Currently the repo contains only assets and a README — there is no `index.html`, no game logic, no `package.json`, and no build/test/lint tooling. The first implementation work will need to create the HTML/CSS/JS entry points from scratch.

## Goal (from README.md)

Build an Arkanoid game using plain HTML, CSS, and JavaScript with **zero dependencies** (no frameworks, no bundlers, no npm packages). The game should be playable by simply opening the page (or serving it statically).

## Assets already prepared

- `assets/spritesheet-breakout.png` — sprite sheet image with paddle, ball, and colored block sprites.
- `assets/spritesheet.js` — plain JS module (no imports/exports, expects to be loaded via `<script>` tag) that defines sprite coordinates and helper functions:
  - `loadSpritesheet(cb)` — loads the PNG onto an offscreen canvas and invokes `cb` once (and any queued callbacks) when ready. Safe to call multiple times before load completes.
  - `drawSprite(ctx, name, x, y, w, h)` — draws a sprite by name onto a canvas context. Block sprites use the `block_<color>` naming convention (e.g. `block_red`, `block_cyan`) which map into `SPRITES.blocks[color]`; other names (`paddle`, `ball`) map directly into `SPRITES`.
  - `drawFrame(ctx, frame, x, y, w, h)` — draws a single explosion animation frame (a `{sx, sy, sw, sh}` rect) rather than a named sprite.
  - `EXPLOSION_FRAMES` — per-color (red, cyan, green, magenta, yellow, hotpink, gray) arrays of 4 animation frames for block-break explosions; `EXPLOSION_DURATION` (150ms) is the suggested total playback time.
  - Available block colors: gray, red, yellow, cyan, magenta, hotpink, green.
- `assets/sounds/ball-bounce.mp3` — sound effect for ball/paddle or ball/wall collisions.
- `assets/sounds/break-sound.mp3` — sound effect for a block being destroyed.

When implementing the game, load `assets/spritesheet.js` as a script and call `loadSpritesheet()` before the game loop starts drawing, since sprites won't render until the image finishes loading.

## Development

There is no build step or package manager — this is meant to stay dependency-free. Serve the directory with any static file server (e.g. `python -m http.server`) and open it in a browser to test. There are no automated tests, lint configs, or CI at this time.
