# Test Guide

## How the Test Harness Works

### setup.js

Each `beforeEach`:
1. Enables fake timers (`vi.useFakeTimers`)
2. Builds a minimal DOM with all element IDs the game references
3. Loads all game scripts in order via `vm.runInThisContext()` (utils → config → game → systems → ui-build)
4. Calls `G._initUpgrades()` to populate `G.upgrades` and `G.talents`

Each `afterEach`:
1. Restores all mocks (`vi.restoreAllMocks`)
2. Restores real timers (`vi.useRealTimers`)

### Script Loading

- `utils.js` uses `const` for top-level helpers (`$`, `rnd`, `rng`, `DOM`). The loader replaces `const`/`let` with `var` so they attach to `globalThis`.
- All other scripts use `var` already and work as-is.
- Total script size is ~30KB — fast to reload every test.

### DOM Stubs

- `bloodCanvas` is a `<canvas>` element; all others are `<div>`s.
- `HTMLCanvasElement.prototype.getContext` is stubbed (jsdom has no canvas).
- `window._bP` and `window._bS` are reset to empty arrays (blood particle system).

## How to Add a New Test File

1. Create `tests/my-feature.test.js`
2. Use `describe`/`it`/`expect`/`vi` globals (vitest globals enabled)
3. The game state (`G`) is fully reset each test via setup.js — no manual setup needed
4. Run: `npm test`

## Conventions

### Never call `G.init()`
`G.init()` starts animation loops, event listeners, and intervals. Use `G._initUpgrades()` (already done in setup) and set state directly.

### Stub UI methods for prestige/KO tests
Methods like `buildShop`, `buildPrestige`, `updateHUD`, `spawnMiniClaudes` etc. do heavy DOM work. Stub them:
```js
vi.spyOn(G, 'updateHUD').mockImplementation(() => {});
vi.spyOn(G, 'buildShop').mockImplementation(() => {});
// etc.
```

### Use fake timers
Fake timers are enabled by default. Advance time with:
```js
vi.advanceTimersByTime(2000); // advance 2 seconds
```

### Testing game state
Set properties on `G`, call a method, assert results:
```js
G.round = 5;
G.prestigeCount = 2;
G.setMaxHealth();
expect(G.maxHealth).toBeGreaterThan(100);
```

### Testing save/load
```js
G.pp = 1000;
G.saveGame();
var d = JSON.parse(localStorage.getItem('punch-claude-v41'));
G._initUpgrades(); // reset
G._applyLoadData(d);
expect(G.pp).toBe(1000);
```
