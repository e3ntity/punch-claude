describe('Combat / KO (Bug #2)', () => {
  beforeEach(() => {
    // Stub UI methods that touch DOM heavily
    vi.spyOn(G, 'updateHUD').mockImplementation(() => {});
    vi.spyOn(G, 'checkBadges').mockImplementation(() => {});
    vi.spyOn(G, 'updateStats').mockImplementation(() => {});
    vi.spyOn(G, 'buildPrestige').mockImplementation(() => {});
    vi.spyOn(G, 'buildShop').mockImplementation(() => {});
    vi.spyOn(G, 'buildBadges').mockImplementation(() => {});
    vi.spyOn(G, 'buildWeaponBar').mockImplementation(() => {});
    vi.spyOn(G, 'spawnMiniClaudes').mockImplementation(() => {});
    vi.spyOn(G, 'renderMiniClaudes').mockImplementation(() => {});
    G.miniClaudes = [];
  });

  it('triggerKO sets _roundAdvancing and schedules nextRound', () => {
    G.isKO = true;
    G.health = 0;
    G.roundStartTime = Date.now() - 5000;
    expect(G._roundAdvancing).toBe(false);
    G.triggerKO();
    expect(G._roundAdvancing).toBe(true);
  });

  it('second triggerKO does NOT schedule nextRound again', () => {
    G.isKO = true;
    G.health = 0;
    G.roundStartTime = Date.now() - 5000;
    G.triggerKO();
    expect(G._roundAdvancing).toBe(true);
    // Call again — should not double-schedule
    var roundBefore = G.round;
    G.triggerKO();
    vi.advanceTimersByTime(2000);
    // nextRound should only have been called once
    expect(G.round).toBe(roundBefore + 1);
  });

  it('triggerMiniKO respects _roundAdvancing flag', () => {
    G.isKO = true;
    G.health = 0;
    G.miniClaudes = [{ health: 0, maxHealth: 100, isKO: true }];
    G._roundAdvancing = true;
    var roundBefore = G.round;
    G.triggerMiniKO(0);
    vi.advanceTimersByTime(2000);
    // Should NOT advance since _roundAdvancing was already true
    expect(G.round).toBe(roundBefore);
  });

  it('nextRound resets _roundAdvancing to false', () => {
    G._roundAdvancing = true;
    G.nextRound();
    expect(G._roundAdvancing).toBe(false);
  });

  it('nextRound increments round and resets state', () => {
    G.round = 3;
    G.combo = 10;
    G.isKO = true;
    G.nosebleedLevel = 5;
    G.nextRound();
    expect(G.round).toBe(4);
    expect(G.combo).toBe(0);
    expect(G.isKO).toBe(false);
    expect(G.nosebleedLevel).toBe(0);
  });
});
