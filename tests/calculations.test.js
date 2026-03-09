describe('Core Calculations', () => {
  describe('getPunchDmg', () => {
    it('returns base damage with no upgrades', () => {
      var dmg = G.getPunchDmg(1, 1);
      // base = 4 * wD(1) * zM(1) * pp(1) * hh(1) * badge(1) = 4
      expect(dmg).toBe(4);
    });

    it('scales with weapon and zone multipliers', () => {
      var dmg = G.getPunchDmg(3, 1.5);
      expect(dmg).toBe(4 * 3 * 1.5);
    });

    it('scales with punchPower upgrade', () => {
      G.upgrades.punchPower.level = 5;
      var dmg = G.getPunchDmg(1, 1);
      // pp effect = 1 + 5*0.25 = 2.25
      expect(dmg).toBeCloseTo(4 * 2.25);
    });

    it('scales with badge multiplier', () => {
      G.earnedBadges.add('firstBlood'); // 1.05x
      var dmg = G.getPunchDmg(1, 1);
      expect(dmg).toBeCloseTo(4 * 1.05);
    });
  });

  describe('getKOReward', () => {
    it('returns positive base reward at round 1', () => {
      G.round = 1;
      G.prestigeCount = 0;
      var reward = G.getKOReward();
      expect(reward).toBeGreaterThan(0);
    });

    it('scales with koBonus upgrade', () => {
      G.round = 1;
      G.prestigeCount = 0;
      var base = G.getKOReward();
      G.upgrades.koBonus.level = 5;
      var boosted = G.getKOReward();
      expect(boosted).toBeGreaterThan(base);
    });

    it('applies mutation koRewardMult', () => {
      G.round = 1;
      G.prestigeCount = 0;
      var base = G.getKOReward();
      G._mutMods = { koRewardMult: 4 };
      var boosted = G.getKOReward();
      expect(boosted).toBe(Math.round(base * 4));
    });

    it('applies claudesTears relic bonus', () => {
      G.round = 1;
      G.prestigeCount = 0;
      var base = G.getKOReward();
      G.equippedRelics = ['claudesTears'];
      var boosted = G.getKOReward();
      expect(boosted).toBe(Math.round(base * 1.4));
    });
  });

  describe('getCost', () => {
    it('returns baseCost at level 0', () => {
      var cost = G.getCost({ baseCost: 100, costMult: 1.5, level: 0 });
      expect(cost).toBe(100);
    });

    it('scales exponentially with level', () => {
      var cost = G.getCost({ baseCost: 100, costMult: 1.5, level: 3 });
      expect(cost).toBe(Math.floor(100 * Math.pow(1.5, 3)));
    });
  });

  describe('getPrestigeShards', () => {
    it('returns 0 below KO threshold', () => {
      G.totalKOs = 0;
      G.prestigeCount = 0;
      expect(G.getPrestigeShards()).toBe(0);
    });

    it('returns positive above threshold', () => {
      G.totalKOs = 100;
      G.round = 10;
      G.totalPPEarned = 100000;
      G.prestigeCount = 0;
      expect(G.getPrestigeShards()).toBeGreaterThan(0);
    });
  });

  describe('setMaxHealth', () => {
    it('scales with round', () => {
      G.prestigeCount = 0;
      G.round = 1;
      G.setMaxHealth();
      var hp1 = G.maxHealth;
      G.round = 5;
      G.setMaxHealth();
      expect(G.maxHealth).toBeGreaterThan(hp1);
    });

    it('scales with prestige level', () => {
      G.round = 1;
      G.prestigeCount = 0;
      G.setMaxHealth();
      var hp0 = G.maxHealth;
      G.prestigeCount = 3;
      G.setMaxHealth();
      expect(G.maxHealth).toBeGreaterThan(hp0);
    });

    it('applies mutation enemyHPMult', () => {
      G.round = 1;
      G.prestigeCount = 0;
      G._mutMods = {};
      G.setMaxHealth();
      var base = G.maxHealth;
      G._mutMods = { enemyHPMult: 2 };
      G.setMaxHealth();
      expect(G.maxHealth).toBe(Math.round(base * 2));
    });
  });
});
