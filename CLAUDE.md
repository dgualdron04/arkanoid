# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Implemented. `index.html` + `style.css` + `game.js` (single file, ~450 lines, no modules) form a working Arkanoid with 3 sequential levels, block-break explosions, sound with mute, and high-score persistence. See `specs/` for the full history and rationale of what was built.

## Goal (from README.md)

Build an Arkanoid game using plain HTML, CSS, and JavaScript with **zero dependencies** (no frameworks, no bundlers, no npm packages). The game should be playable by simply opening the page (or serving it statically).

## Spec-driven development

All feature work in this repo is planned and recorded as a spec **before** (or alongside) implementation, in `specs/NN-kebab-case-name.md`, numbered sequentially. Read the existing specs before adding a new one — each spec builds on the state left by the previous ones and explicitly declares its dependencies.

### When to write a spec

Any change that adds or materially alters gameplay behavior (new mechanic, new screen/overlay, new persisted state, new asset usage) gets a spec. Trivial fixes, refactors, or typo corrections to already-implemented behavior don't need one.

### Spec file structure

Every spec follows this exact section order (see `specs/01-mvp-jugable.md` through `specs/04-multiples-niveles.md` for full examples):

1. **Title** — `# SPEC NN — <name>`
2. **Header block** (blockquote):
   - `> **Status:**` — `Propuesto` while being designed, `Implementado` once the acceptance criteria are met.
   - `> **Depends on:**` — links to prior specs using `[[NN-kebab-case-name]]` wikilink syntax, or `Ninguno` if it's the first.
   - `> **Date:**` — date the spec was written.
   - `> **Objective:**` — one sentence, specific enough to double as the PR/commit summary.
3. **Scope** — `**In:**` and `**Out of scope (queda para specs futuras):**` bullet lists. Be explicit about what is deliberately excluded so the next spec knows what's still available to claim.
4. **Data model** — a fenced `js` block showing the exact shape of new/changed `state` fields, constants, and any `localStorage` keys, followed by a short prose "Convenciones" list explaining invariants (e.g. 1-indexed vs 0-indexed, when a flag gets reset, who owns clearing an array).
5. **Implementation plan** — a numbered list of small, sequential, independently-testable steps. Each step ends with "Test manual: ..." describing the exact manual check to perform in-browser after that step (this repo has no automated tests, so this is the verification record).
6. **Acceptance criteria** — a checklist (`- [x]` once implemented, `- []` while pending) restating the scope as verifiable, observable outcomes.
7. **Decisions** — bullet list of `**Sí:**` / `**No:**` calls, each with a `Razón:` explaining *why*, especially where the user made an explicit tradeoff. This is the most important section to keep honest — it's the record of intent that prevents re-litigating settled questions in later specs.
8. **Risks** — a `| Riesgo | Mitigación |` table for anything non-obvious that could break silently.
9. **What is *not* in this spec** — restates the out-of-scope list as a closing summary, ending with "Cada uno de estos, si se implementa, va en su propio spec."

Specs are written in Spanish, matching the existing corpus.

### Conventions this establishes for game.js

- `state` is a single global object; new features add fields to it and to `resetGame()` in the same spec.
- Persisted values go in `localStorage` under a versioned key (`arkanoid:<name>:v1`), read/written through dedicated `load*`/`save*` helpers wrapped in try/catch — see `loadHighScore`/`saveHighScore` and `loadMutedPreference`/`saveMutedPreference`.
- Timed visual effects (explosions) key off `Date.now()`, not frame counts, and live in an array on `state` so multiple instances can run concurrently.
- The single `div#overlay` is reused for every full-screen message (start prompt, level-complete, game-over, victory) rather than adding new DOM elements per state; mutually-exclusive boolean flags on `state` (e.g. `awaitingNextLevel`) disambiguate which click-handler branch should run.
- New specs should prefer extending this shared overlay/state/localStorage pattern over introducing a new mechanism, unless a Decision explicitly justifies deviating from it.

## Assets already prepared

- `assets/spritesheet-breakout.png` — sprite sheet image with paddle, ball, and colored block sprites.
- `assets/spritesheet.js` — plain JS module (no imports/exports, loaded via `<script>` tag) that defines sprite coordinates and helper functions:
  - `loadSpritesheet(cb)` — loads the PNG onto an offscreen canvas and invokes `cb` once (and any queued callbacks) when ready. Safe to call multiple times before load completes.
  - `drawSprite(ctx, name, x, y, w, h)` — draws a sprite by name onto a canvas context. Block sprites use the `block_<color>` naming convention (e.g. `block_red`, `block_cyan`) which map into `SPRITES.blocks[color]`; other names (`paddle`, `ball`) map directly into `SPRITES`.
  - `drawFrame(ctx, frame, x, y, w, h)` — draws a single explosion animation frame (a `{sx, sy, sw, sh}` rect) rather than a named sprite.
  - `EXPLOSION_FRAMES` — per-color (red, cyan, green, magenta, yellow, hotpink, gray) arrays of 4 animation frames for block-break explosions; `EXPLOSION_DURATION` (150ms) is the suggested total playback time.
  - Available block colors: gray, red, yellow, cyan, magenta, hotpink, green.
- `assets/sounds/ball-bounce.mp3` — sound effect for ball/paddle or ball/wall collisions.
- `assets/sounds/break-sound.mp3` — sound effect for a block being destroyed.

`game.js` loads `assets/spritesheet.js` and calls `loadSpritesheet()` before the game loop starts drawing.

## Development

There is no build step or package manager — this is meant to stay dependency-free. Serve the directory with any static file server (e.g. `python -m http.server`) and open it in a browser to test. There are no automated tests, lint configs, or CI at this time; manual test steps are recorded per-step in each spec's Implementation plan instead.
