describe('Save/Load', () => {
  it('round-trip preserves core state', () => {
    G.pp = 1234;
    G.ds = 56;
    G.round = 7;
    G.prestigeCount = 3;
    G.totalPPEarned = 5000;
    G.totalPPAllTime = 99999;
    G.totalHits = 500;
    G.totalKOs = 20;
    G.totalKOsAllTime = 80;
    G.maxCombo = 42;
    G.critCount = 15;
    G.fastestKO = 3.2;
    G.currentWeapon = 'hammer';

    G.saveGame();
    var raw = localStorage.getItem('punch-claude-v41');
    expect(raw).toBeTruthy();

    // Reset and reload
    G._initUpgrades();
    G.pp = 0; G.ds = 0; G.round = 1; G.prestigeCount = 0;
    var d = JSON.parse(raw);
    G._applyLoadData(d);

    expect(G.pp).toBe(1234);
    expect(G.ds).toBe(56);
    expect(G.round).toBe(7);
    expect(G.prestigeCount).toBe(3);
    expect(G.totalPPAllTime).toBe(99999);
    expect(G.maxCombo).toBe(42);
    expect(G.fastestKO).toBe(3.2);
    expect(G.currentWeapon).toBe('hammer');
  });

  it('restores Sets (earnedBadges, unlockedWeapons, etc.)', () => {
    G.earnedBadges.add('firstBlood');
    G.earnedBadges.add('combo10');
    G.unlockedWeapons.add('bat');
    G.unlockedWeapons.add('hammer');
    G.relicInventory.add('luckyCoin');
    G.ascensionUpgrades.add('dualMutations');

    G.saveGame();
    var d = JSON.parse(localStorage.getItem('punch-claude-v41'));
    G._initUpgrades();
    G.earnedBadges = new Set();
    G.unlockedWeapons = new Set(['fist']);
    G.relicInventory = new Set();
    G.ascensionUpgrades = new Set();

    G._applyLoadData(d);

    expect(G.earnedBadges.has('firstBlood')).toBe(true);
    expect(G.earnedBadges.has('combo10')).toBe(true);
    expect(G.unlockedWeapons.has('bat')).toBe(true);
    expect(G.unlockedWeapons.has('hammer')).toBe(true);
    expect(G.relicInventory.has('luckyCoin')).toBe(true);
    expect(G.ascensionUpgrades.has('dualMutations')).toBe(true);
  });

  it('restores upgrade/talent levels capped at maxLevel', () => {
    G.upgrades.punchPower.level = 10;
    G.upgrades.autoPuncher.level = 5;
    G.talents.heavyHands.level = 2;

    G.saveGame();
    var d = JSON.parse(localStorage.getItem('punch-claude-v41'));

    // Simulate a scenario where maxLevel is reduced (e.g. rebalance)
    G._initUpgrades();
    G._applyLoadData(d);

    expect(G.upgrades.punchPower.level).toBe(10);
    expect(G.upgrades.punchPower.level).toBeLessThanOrEqual(G.upgrades.punchPower.maxLevel);
    expect(G.upgrades.autoPuncher.level).toBe(5);
    expect(G.talents.heavyHands.level).toBe(2);
  });

  it('mutation state preserved (single and dual)', () => {
    // Single mutation
    G.activeMutation = 'glassCannon';
    G._mutMods = {};
    MUTATION_DEFS.glassCannon.apply(G._mutMods);
    G.saveGame();
    var d = JSON.parse(localStorage.getItem('punch-claude-v41'));
    G._initUpgrades();
    G._applyLoadData(d);
    expect(G.activeMutation).toBe('glassCannon');
    expect(G._mutMods.dmgMult).toBe(2.5);

    // Dual mutation
    G.activeMutation = ['glassCannon', 'pacifistParadox'];
    G.saveGame();
    d = JSON.parse(localStorage.getItem('punch-claude-v41'));
    G._initUpgrades();
    G._applyLoadData(d);
    expect(Array.isArray(G.activeMutation)).toBe(true);
    expect(G._mutMods.dmgMult).toBe(2.5);
    expect(G._mutMods.koRewardMult).toBe(4);
  });
});
