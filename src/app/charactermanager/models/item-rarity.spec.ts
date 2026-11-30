import {
  ATTUNEMENT_NOTE_MAX, ITEM_RARITIES, asRarity, attunementLabel, isArtifact, itemTag, magicExport, magicFieldsProblem,
  magicStamp, matchesRarity, raritiesIn, rarityLabel, rarityWord,
} from './item-rarity';

describe('item rarity', () => {
  it('lists the six rarities from common to artifact', () => {
    expect(ITEM_RARITIES).toEqual(['COMMON', 'UNCOMMON', 'RARE', 'VERY_RARE', 'LEGENDARY', 'ARTIFACT']);
  });

  it('labels each rarity in words', () => {
    expect(ITEM_RARITIES.map(rarityLabel))
      .toEqual(['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary', 'Artifact']);
  });

  it('labels no rarity, or one it does not know, as nothing', () => {
    expect(rarityLabel(null)).toBe('');
    expect(rarityLabel(undefined)).toBe('');
    expect(rarityLabel('MYTHIC')).toBe('');
  });

  it('reads a rarity however it is written', () => {
    expect(asRarity('very rare')).toBe('VERY_RARE');
    expect(asRarity('Very-Rare')).toBe('VERY_RARE');
    expect(asRarity(' legendary ')).toBe('LEGENDARY');
    expect(asRarity('VERY_RARE')).toBe('VERY_RARE');
    expect(asRarity('')).toBeNull();
    expect(asRarity(3)).toBeNull();
  });

  describe('attunementLabel', () => {
    it('says an item requires attunement', () => {
      expect(attunementLabel(true, null)).toBe('Requires attunement');
      expect(attunementLabel(true, '  ')).toBe('Requires attunement');
    });

    it('adds the restriction after it', () => {
      expect(attunementLabel(true, 'by a Sorcerer, Warlock, or Wizard'))
        .toBe('Requires attunement by a Sorcerer, Warlock, or Wizard');
    });

    it('says nothing for an item that needs none, even with a note', () => {
      expect(attunementLabel(false, 'by a wizard')).toBe('');
      expect(attunementLabel(undefined)).toBe('');
      expect(attunementLabel(null, null)).toBe('');
    });
  });

  describe('itemTag', () => {
    it('is null for a mundane item, so nothing is shown', () => {
      expect(itemTag({})).toBeNull();
      expect(itemTag({ rarity: null, requiresAttunement: false, attunementNote: null })).toBeNull();
      expect(itemTag(null)).toBeNull();
      expect(itemTag({ attunementNote: 'by a wizard' })).toBeNull();
    });

    it('gives the rarity and the attunement, apart and as one line', () => {
      expect(itemTag({ rarity: 'VERY_RARE', requiresAttunement: true, attunementNote: 'by a wizard' })).toEqual({
        rarity: 'VERY_RARE',
        rarityLabel: 'Very Rare',
        attunement: 'Requires attunement by a wizard',
        text: 'Very Rare · Requires attunement by a wizard',
      });
    });

    it('gives a rarity on its own', () => {
      expect(itemTag({ rarity: 'COMMON' })).toEqual({
        rarity: 'COMMON', rarityLabel: 'Common', attunement: '', text: 'Common',
      });
    });

    it('gives attunement on its own for an item with no rarity', () => {
      expect(itemTag({ requiresAttunement: true })?.text).toBe('Requires attunement');
    });
  });

  it('knows an artifact', () => {
    expect(isArtifact({ rarity: 'ARTIFACT' })).toBeTrue();
    expect(isArtifact({ rarity: 'LEGENDARY' })).toBeFalse();
    expect(isArtifact({})).toBeFalse();
    expect(isArtifact(null)).toBeFalse();
  });

  describe('magicStamp', () => {
    it('stamps nothing on a mundane item', () => {
      expect(magicStamp({})).toEqual({});
      expect(magicStamp({ rarity: null, requiresAttunement: false, attunementNote: null })).toEqual({});
      expect(magicStamp(undefined)).toEqual({});
    });

    it('stamps only the fields that have a value', () => {
      expect(magicStamp({ rarity: 'RARE', requiresAttunement: false })).toEqual({ rarity: 'RARE' });
      expect(magicStamp({ rarity: 'RARE', requiresAttunement: true }))
        .toEqual({ rarity: 'RARE', requiresAttunement: true });
      expect(magicStamp({ rarity: 'rare', requiresAttunement: true, attunementNote: ' by a bard ' }))
        .toEqual({ rarity: 'RARE', requiresAttunement: true, attunementNote: 'by a bard' });
    });

    it('drops a restriction on an item that needs no attunement', () => {
      expect(magicStamp({ rarity: 'UNCOMMON', attunementNote: 'by a bard' })).toEqual({ rarity: 'UNCOMMON' });
    });
  });

  describe('rarity filter', () => {
    const list = [
      { name: 'Longsword' },
      { name: 'Staff of Skulls (Rare)', rarity: 'RARE' },
      { name: 'Staff of Skulls (Legendary)', rarity: 'LEGENDARY' },
      { name: 'Wand of Sparks', rarity: 'COMMON' },
      { name: 'Dagger', rarity: null },
    ];

    it('lists the rarities that are present, in rarity order', () => {
      expect(raritiesIn(list)).toEqual(['COMMON', 'RARE', 'LEGENDARY']);
      expect(raritiesIn([{ name: 'Longsword' }, { name: 'Dagger', rarity: null }] as never)).toEqual([]);
    });

    it('matches everything, the mundane items, or one rarity', () => {
      const names = (filter: Parameters<typeof matchesRarity>[1]) =>
        list.filter(i => matchesRarity(i, filter)).map(i => i.name);
      expect(names('ALL').length).toBe(5);
      expect(names('MUNDANE')).toEqual(['Longsword', 'Dagger']);
      expect(names('RARE')).toEqual(['Staff of Skulls (Rare)']);
      expect(names('ARTIFACT')).toEqual([]);
    });
  });
});

describe('magic fields on a hand-written item', () => {
  it('writes a rarity out the way pasted JSON shows it, and reads it back', () => {
    expect(ITEM_RARITIES.map(rarityWord)).toEqual(['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact']);
    expect(ITEM_RARITIES.map(r => asRarity(rarityWord(r)))).toEqual([...ITEM_RARITIES]);
    expect(rarityWord(null)).toBe('');
  });

  it('exports only the fields that have a value', () => {
    expect(magicExport({})).toEqual({});
    expect(magicExport({ rarity: 'VERY_RARE', requiresAttunement: true, attunementNote: 'by a bard' }))
      .toEqual({ rarity: 'very rare', requiresAttunement: true, attunementNote: 'by a bard' });
    expect(magicExport({ rarity: 'COMMON', requiresAttunement: false })).toEqual({ rarity: 'common' });
  });

  it('finds nothing wrong with good fields, or with none', () => {
    expect(magicFieldsProblem({})).toBeNull();
    expect(magicFieldsProblem({ rarity: null, requiresAttunement: null, attunementNote: null })).toBeNull();
    expect(magicFieldsProblem({ rarity: 'Very Rare', requiresAttunement: true, attunementNote: 'by a wizard' })).toBeNull();
    expect(magicFieldsProblem({ rarity: 'legendary', requiresAttunement: false })).toBeNull();
    expect(magicFieldsProblem({ rarity: '  ', attunementNote: '' })).toBeNull();
  });

  it('refuses a rarity it does not know', () => {
    const problem = 'rarity must be one of common, uncommon, rare, very rare, legendary, artifact.';
    expect(magicFieldsProblem({ rarity: 'epic' })).toBe(problem);
    expect(magicFieldsProblem({ rarity: 3 })).toBe(problem);
  });

  it('refuses a requiresAttunement that is not true or false', () => {
    expect(magicFieldsProblem({ requiresAttunement: 'yes' })).toBe('requiresAttunement must be true or false when present.');
  });

  it('refuses a restriction that is not text, is too long, or has no attunement to restrict', () => {
    expect(ATTUNEMENT_NOTE_MAX).toBe(120);
    expect(magicFieldsProblem({ requiresAttunement: true, attunementNote: 5 }))
      .toBe('attunementNote must be a string when present.');
    expect(magicFieldsProblem({ requiresAttunement: true, attunementNote: 'x'.repeat(121) }))
      .toBe('attunementNote must be 120 characters or fewer.');
    expect(magicFieldsProblem({ requiresAttunement: true, attunementNote: 'x'.repeat(120) })).toBeNull();
    expect(magicFieldsProblem({ attunementNote: 'by a wizard' })).toBe('attunementNote needs "requiresAttunement": true.');
    expect(magicFieldsProblem({ requiresAttunement: false, attunementNote: 'by a wizard' }))
      .toBe('attunementNote needs "requiresAttunement": true.');
  });
});
