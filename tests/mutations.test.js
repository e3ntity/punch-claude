describe('Mutations (Bug #3)', () => {
  it('_applyLoadData with activeMutation: null → empty _mutMods', () => {
    G._applyLoadData({
      activeMutation: null,
      pp: 0, ds: 0, round: 1, prestigeCount: 0,
    });
    expect(G._mutMods).toEqual({});
    expect(G.activeMutation).toBeNull();
  });

  it('_applyLoadData with single string mutation applies mods', () => {
    G._applyLoadData({
      activeMutation: 'glassCannon',
      pp: 0, ds: 0, round: 1, prestigeCount: 2,
    });
    expect(G.activeMutation).toBe('glassCannon');
    expect(G._mutMods.dmgMult).toBe(2.5);
    expect(G._mutMods.enemyHPMult).toBe(2);
  });

  it('_applyLoadData with array of 2 mutations applies both mods', () => {
    G._applyLoadData({
      activeMutation: ['glassCannon', 'pacifistParadox'],
      pp: 0, ds: 0, round: 1, prestigeCount: 2,
    });
    expect(Array.isArray(G.activeMutation)).toBe(true);
    expect(G._mutMods.dmgMult).toBe(2.5);
    expect(G._mutMods.hitPPMult).toBe(0);
    expect(G._mutMods.koRewardMult).toBe(4);
  });

  it('_applyMutationSelection single key sets activeMutation as string', () => {
    vi.spyOn(G, 'setMaxHealth').mockImplementation(() => {});
    G._applyMutationSelection(['comboFrenzy']);
    expect(G.activeMutation).toBe('comboFrenzy');
    expect(G._mutMods.comboWindowMult).toBe(0.5);
    expect(G._mutMods.comboMultMult).toBe(1.5);
  });

  it('_applyMutationSelection dual keys sets activeMutation as array', () => {
    vi.spyOn(G, 'setMaxHealth').mockImplementation(() => {});
    G._applyMutationSelection(['glassCannon', 'speedDemon']);
    expect(Array.isArray(G.activeMutation)).toBe(true);
    expect(G.activeMutation).toEqual(['glassCannon', 'speedDemon']);
    expect(G._mutMods.dmgMult).toBe(2.5);
    // speedDemon multiplies existing enemyHPMult: 2 * 0.6 = 1.2
    expect(G._mutMods.enemyHPMult).toBeCloseTo(1.2);
  });
});
