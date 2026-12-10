import { PcItem } from '../models/pc';
import { canEquip } from './equippable';

describe('canEquip', () => {
  const line = (name: string, over: Partial<PcItem> = {}): PcItem => ({ name, category: 'gear', qty: 1, ...over });

  it('is true for weapons and armor', () => {
    expect(canEquip(line('Longsword', { category: 'weapon' }))).toBeTrue();
    expect(canEquip(line('Shield', { category: 'armor' }))).toBeTrue();
  });

  it('is false for spell components, transport and treasure', () => {
    expect(canEquip(line('Diamond dust', { category: 'material-component' }))).toBeFalse();
    expect(canEquip(line('Riding Horse', { category: 'transport' }))).toBeFalse();
    expect(canEquip(line('Ruby', { category: 'treasure' }))).toBeFalse();
  });

  it('is false for a category this client does not know', () => {
    expect(canEquip(line('Potion of Speed', { category: 'consumable' as PcItem['category'] }))).toBeFalse();
  });

  it('is false for gear that is used up or worked with', () => {
    for (const name of ['Potion of Healing', 'Potion of Healing ×3', "Thieves' Tools", 'Disguise Kit',
      "Brewer's Supplies", 'Rope (50 feet)', 'Torch', 'Rations', 'Spell Scroll', 'Oil (flask)',
      'Crossbow Bolts (20)', "Explorer's Pack", 'Bedroll']) {
      expect(canEquip(line(name))).withContext(name).toBeFalse();
    }
  });

  it('is true for gear that can be worn or held, such as the armor of an older starting kit', () => {
    for (const name of ['Studded Leather Armor', 'Chain Mail', 'Shield', 'Cloak of Elvenkind', 'Lute (silvered)',
      'Holy Symbol', 'Signet Ring', 'Bear Totem Cloak']) {
      expect(canEquip(line(name))).withContext(name).toBeTrue();
    }
  });

  it('does not take a word inside a longer word for a match', () => {
    expect(canEquip(line('Toolbelt of the Tinker'))).toBeTrue();
    expect(canEquip(line('Ropewalker Boots'))).toBeTrue();
  });

  it('is true for gear that requires attunement, whatever it is called', () => {
    expect(canEquip(line('Arrow-Catching Shield', { requiresAttunement: true }))).toBeTrue();
  });

  it('always lets an equipped line be taken off', () => {
    expect(canEquip(line("Brewer's Supplies", { equipped: true }))).toBeTrue();
    expect(canEquip(line('Ruby', { category: 'treasure', equipped: true }))).toBeTrue();
  });

  it('is false for a dropped line', () => {
    expect(canEquip(line('Longsword', { category: 'weapon', status: 'dropped' }))).toBeFalse();
  });
});
