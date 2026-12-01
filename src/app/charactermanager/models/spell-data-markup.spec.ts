import { DndSpell } from './dnd-api.types';

/**
 * Every shipped spell file is shown as plain text: the spell card, the level-up and
 * creation pickers and the spell follower dialog print the description as it is, with no
 * Markdown. So no file may carry Markdown emphasis — `**Combat.**` would show its asterisks
 * on the sheet. (The Arcana Unleashed file's own spec also bans underscores; this guard
 * covers every file.)
 */
describe('spell data markup (every file under assets/data/spells)', () => {
  const FILES = ['srd-5.2-spells.json', 'phb-2024-supplement.json', 'wow-spells.json', 'arcana-unleashed-spells.json'];
  let byFile: Record<string, DndSpell[]>;

  beforeAll(async () => {
    const loaded = await Promise.all(
      FILES.map(f => fetch(`/assets/data/spells/${f}`).then(r => r.json() as Promise<DndSpell[]>)));
    byFile = Object.fromEntries(FILES.map((f, i) => [f, loaded[i]]));
  });

  const texts = (s: DndSpell) =>
    [s.description, s.eli5, s.higherLevelSlot, s.material, s.castingTrigger].filter((t): t is string => !!t);

  for (const file of FILES) {
    it(`${file} has no asterisk emphasis in any text`, () => {
      expect(byFile[file].length).toBeGreaterThan(0);
      const marked = byFile[file].filter(s => texts(s).some(t => t.includes('*'))).map(s => s.name);
      expect(marked).withContext(`${file}: spells whose text shows asterisks`).toEqual([]);
    });
  }

  it("spells Find Familiar's forms without stray markup", () => {
    const familiar = byFile['srd-5.2-spells.json'].find(s => s.name === 'Find Familiar')!;
    expect(familiar.description).toContain('you choose: Bat, Cat, Frog, Hawk, Lizard, Octopus, Owl, Rat, Raven, Spider, Weasel, or another Beast');
  });
});
