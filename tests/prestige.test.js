describe('Prestige (Bugs #4 & #5)', () => {
  beforeEach(() => {
    // Stub heavy UI methods
    vi.spyOn(G, 'updateHUD').mockImplementation(() => {});
    vi.spyOn(G, 'checkBadges').mockImplementation(() => {});
    vi.spyOn(G, 'updateStats').mockImplementation(() => {});
    vi.spyOn(G, 'buildPrestige').mockImplementation(() => {});
    vi.spyOn(G, 'buildShop').mockImplementation(() => {});
    vi.spyOn(G, 'buildBadges').mockImplementation(() => {});
    vi.spyOn(G, 'buildWeaponBar').mockImplementation(() => {});
    vi.spyOn(G, 'spawnMiniClaudes').mockImplementation(() => {});
    vi.spyOn(G, 'renderMiniClaudes').mockImplementation(() => {});
    vi.spyOn(G, 'applyLevelSkin').mockImplementation(() => {});
    vi.spyOn(G, 'updatePlayerHPBar').mockImplementation(() => {});
    vi.spyOn(G, 'saveGame').mockImplementation(() => {});
    vi.spyOn(G, 'checkMilestone').mockReturnValue(false);
    vi.spyOn(G, 'showMutationPicker').mockImplementation(function (cb) { if (cb) cb(); });
  });

  describe('Bug #4: startTauntLoop called inside unpause callback', () => {
    it('startTauntLoop does nothing at prestigeCount < 5', () => {
      G.prestigeCount = 4;
      G._tauntTimeout = null;
      G.startTauntLoop();
      // Should not have scheduled anything
      expect(G._tauntTimeout).toBeNull();
    });

    it('startTauntLoop is called in unpause callback, not before pause', () => {
      var startTauntSpy = vi.spyOn(G, 'startTauntLoop');
      // Set up prestige conditions
      G.totalKOs = 100;
      G.round = 10;
      G.totalPPEarned = 100000;
      G.prestigeCount = 4; // will become 5 after prestige
      G.prestige();
      // showMutationPicker is behind a 300ms setTimeout — advance timers
      vi.advanceTimersByTime(400);
      // startTauntLoop should have been called (prestigeCount is now 5)
      expect(startTauntSpy).toHaveBeenCalled();
    });
  });

  describe('Bug #5: prestige1 flag copied to runtime upgrades', () => {
    it('_initUpgrades copies prestige1 flag from UPGRADE_DEFS', () => {
      G._initUpgrades();
      expect(G.upgrades.playerHP.prestige1).toBe(true);
      expect(G.upgrades.playerDefense.prestige1).toBe(true);
      expect(G.upgrades.playerRegen.prestige1).toBe(true);
      expect(G.upgrades.punchPower.prestige1).toBe(false);
      expect(G.upgrades.koBonus.prestige1).toBe(false);
    });

    it('prestige momentum skips prestige1 upgrades when prestigeCount < 2', () => {
      G.ascensionUpgrades = new Set(['prestigeMomentum']);
      G.totalKOs = 100;
      G.round = 10;
      G.totalPPEarned = 100000;
      G.prestigeCount = 0; // will become 1 after prestige
      G.prestige();
      // Normal upgrades should get level 3
      expect(G.upgrades.punchPower.level).toBe(3);
      expect(G.upgrades.koBonus.level).toBe(3);
      // Prestige1 upgrades should stay at 0 (prestigeCount=1 < 2)
      expect(G.upgrades.playerHP.level).toBe(0);
      expect(G.upgrades.playerDefense.level).toBe(0);
      expect(G.upgrades.playerRegen.level).toBe(0);
    });

    it('prestige momentum includes prestige1 upgrades when prestigeCount >= 2', () => {
      G.ascensionUpgrades = new Set(['prestigeMomentum']);
      G.totalKOs = 100;
      G.round = 10;
      G.totalPPEarned = 100000;
      G.prestigeCount = 1; // will become 2 after prestige
      G.prestige();
      // All upgrades should get level 3
      expect(G.upgrades.punchPower.level).toBe(3);
      expect(G.upgrades.playerHP.level).toBe(3);
      expect(G.upgrades.playerDefense.level).toBe(3);
      expect(G.upgrades.playerRegen.level).toBe(3);
    });
  });

  describe('Basic prestige mechanics', () => {
    it('increments prestigeCount and resets run state', () => {
      G.totalKOs = 100;
      G.round = 10;
      G.totalPPEarned = 100000;
      G.pp = 5000;
      G.ds = 10;
      G.prestigeCount = 0;
      G.prestige();
      expect(G.prestigeCount).toBe(1);
      expect(G.round).toBe(1);
      expect(G.totalKOs).toBe(0);
      expect(G.totalPPEarned).toBe(0);
      // ds should be preserved (plus new shards)
      expect(G.ds).toBeGreaterThanOrEqual(10);
    });

    it('preserves ds across prestiges', () => {
      G.totalKOs = 100;
      G.round = 10;
      G.totalPPEarned = 100000;
      G.ds = 50;
      G.prestigeCount = 0;
      var shards = G.getPrestigeShards();
      G.prestige();
      expect(G.ds).toBe(50 + shards);
    });
  });
});
