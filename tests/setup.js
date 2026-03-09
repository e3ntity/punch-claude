import { readFileSync } from 'fs';
import { resolve } from 'path';
import vm from 'vm';

var root = resolve(__dirname, '..');

// DOM IDs used by the game
var domIDs = [
  'claude','claudeBody','speech','mouth','browL','browR','pupilL','pupilR',
  'tearL','tearR','sweat1','sweat2','dizzyStars','armL','armR','healthFill',
  'combo','ppDisplay','dsDisplay','koCounter','nosebleed','blackEyeL','blackEyeR',
  'autoIndicator','claudeTitle','shirtLogo','hair','accHat','accTie','accCrown',
  'accAntenna','bloodCanvas','head','tauntIndicator','page-shop','page-prestige',
  'page-collection','page-stats','weaponBar','dpsDisplay','zoneComboHint',
  'playerHPWrap','playerHPFill','miniClaudeContainer','buffTray','mutSkipBtn',
];

function buildDOM() {
  document.body.innerHTML = '';
  for (var i = 0; i < domIDs.length; i++) {
    var tag = domIDs[i] === 'bloodCanvas' ? 'canvas' : 'div';
    var el = document.createElement(tag);
    el.id = domIDs[i];
    document.body.appendChild(el);
  }
}

// Stub canvas getContext since jsdom lacks canvas
if (!HTMLCanvasElement.prototype._origGetContext) {
  HTMLCanvasElement.prototype._origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function () {
    return {
      clearRect: function () {},
      beginPath: function () {},
      arc: function () {},
      ellipse: function () {},
      fill: function () {},
      fillRect: function () {},
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      stroke: function () {},
    };
  };
}

// Load order for game scripts
var scriptFiles = [
  'public/js/utils.js',
  'public/js/config.js',
  'public/js/game.js',
  'public/js/systems.js',
  'public/js/ui-build.js',
];

function loadScripts() {
  for (var i = 0; i < scriptFiles.length; i++) {
    var code = readFileSync(resolve(root, scriptFiles[i]), 'utf8');
    // Replace top-level const/let with var so they attach to globalThis
    if (scriptFiles[i].indexOf('utils.js') !== -1) {
      code = code.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
    }
    vm.runInThisContext(code, { filename: scriptFiles[i] });
  }
}

// Blood particle arrays
globalThis._bP = [];
globalThis._bS = [];

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: false });
  buildDOM();
  // Reset globals
  globalThis._bP = [];
  globalThis._bS = [];
  loadScripts();
  G._initUpgrades();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
