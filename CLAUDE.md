# Punch Claude

Vanilla JS idle/clicker game. No build system. Deployed via Vercel.

## Before you start

Load the relevant `.agents/` file before working in any area:
- Tests: `.agents/TEST.md

## File Structure

```
public/
  index.html          — single-page HTML shell
  css/                — stylesheets
  js/
    utils.js          — DOM helpers ($, rnd, rng, fmt), visual effects, DOM cache
    config.js         — all game data definitions (upgrades, talents, mutations, relics, badges, etc.)
    game.js           — core game object G: state, mechanics, save/load, combat, prestige
    systems.js        — mutation picker, zone combos, taunt system, relic system, milestones
    ui-build.js       — UI builders (shop, prestige panel, badges, weapon bar, stats)
tests/
  setup.js            — test harness: DOM scaffolding, script loading, reset
  *.test.js           — vitest test files
```

**Script load order:** utils → config → game → systems → ui-build

## Architecture

- All game state lives on the global `G` object, extended across game.js, systems.js, and ui-build.js
- No modules — all scripts use `var` declarations and attach to `G`
- `G.init()` starts the game (loops, events, auto-save) — never call in tests
- Save format: JSON in localStorage under key `punch-claude-v41`

## Testing

Commands:
- `npm test` — run all tests (vitest)
- `npm run test:watch` — watch mode

## Documentation Maintenance

Claude must keep CLAUDE.md and .agents/*.md up-to-date when making architectural changes (new packages, removed code, restructured directories).
- `CLAUDE.md`: super concise and universally applicable to the project
- `.agents/*.md`: concise layouts, build/test/verify commands, conventions per area; keep these minimal
