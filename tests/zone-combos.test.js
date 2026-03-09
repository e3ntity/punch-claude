describe('Zone Combos (Bug #1)', () => {
  it('checkZoneCombos returns early at prestigeCount=0', () => {
    G.prestigeCount = 0;
    G.zoneHistory = ['face', 'face', 'nuts'];
    G.checkZoneCombos();
    // _comboBuff should NOT be set since prestige is 0
    expect(G._comboBuff).toBeNull();
  });

  it('triggers Low Blow at prestigeCount>=1', () => {
    G.prestigeCount = 1;
    G.zoneHistory = ['face', 'face', 'nuts'];
    G.checkZoneCombos();
    expect(G._comboBuff).not.toBeNull();
    expect(G._comboBuff.type).toBe('lowBlow');
  });

  it('clears zoneHistory after a match', () => {
    G.prestigeCount = 1;
    G.zoneHistory = ['face', 'face', 'nuts'];
    G.checkZoneCombos();
    expect(G.zoneHistory).toEqual([]);
  });

  it('no false positive on partial/mismatched sequences', () => {
    G.prestigeCount = 1;
    G.zoneHistory = ['face', 'gut', 'nuts'];
    G.checkZoneCombos();
    expect(G._comboBuff).toBeNull();
  });

  it('triggers Body Shot combo', () => {
    G.prestigeCount = 1;
    G.zoneHistory = ['gut', 'gut', 'gut', 'face'];
    G.checkZoneCombos();
    // Body Shot sets _stunExpiry
    expect(G._stunExpiry).toBeGreaterThan(0);
  });

  it('triggers Full Combo', () => {
    G.prestigeCount = 1;
    G.zoneHistory = ['leg', 'gut', 'face', 'nuts'];
    G.checkZoneCombos();
    expect(G._ppBuffMult).toBe(3);
  });
});
