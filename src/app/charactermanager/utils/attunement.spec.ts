import { PcItem } from '../models/pc';
import {
  ATTUNEMENT_REFUSALS, MAX_ATTUNED_ITEMS, applyAttunement, attuneBlockedReason, attunedCount, attunementCount,
  holdsAttunableItem, isAttuned, withoutAttunement,
} from './attunement';

const magic = (name: string, over: Partial<PcItem> = {}): PcItem =>
  ({ name, category: 'gear', qty: 1, rarity: 'RARE', requiresAttunement: true, ...over });
const mundane = (name: string, over: Partial<PcItem> = {}): PcItem => ({ name, category: 'gear', qty: 1, ...over });

describe('attunement', () => {
  it('allows three attuned items', () => {
    expect(MAX_ATTUNED_ITEMS).toBe(3);
  });

  describe('counting', () => {
    it('counts the attuned lines, leaving out dropped ones', () => {
      const inventory = [
        magic('Ring', { attuned: true }),
        magic('Cloak', { attuned: true, status: 'dropped' }),
        magic('Staff'),
        magic('Amulet', { attuned: false }),
        mundane('Rope'),
      ];
      expect(attunedCount(inventory)).toBe(1);
      expect(isAttuned(inventory[0])).toBeTrue();
      expect(isAttuned(inventory[1])).toBeFalse();
      expect(isAttuned(inventory[2])).toBeFalse();
      expect(isAttuned(null)).toBeFalse();
    });

    it('counts nothing for a missing inventory', () => {
      expect(attunedCount(undefined)).toBe(0);
      expect(attunedCount(null)).toBe(0);
      expect(attunedCount([])).toBe(0);
    });

    it('knows whether the character holds anything to attune to', () => {
      expect(holdsAttunableItem([mundane('Rope')])).toBeFalse();
      expect(holdsAttunableItem([mundane('Wand of Sparks', { rarity: 'COMMON' })])).toBeFalse();
      expect(holdsAttunableItem([mundane('Rope'), magic('Staff')])).toBeTrue();
      expect(holdsAttunableItem([magic('Staff', { status: 'dropped' })])).toBeFalse();
      expect(holdsAttunableItem(undefined)).toBeFalse();
    });

    it('gives the sheet a count only when there is something to attune to', () => {
      expect(attunementCount([mundane('Rope')])).toBeNull();
      expect(attunementCount(undefined)).toBeNull();
      expect(attunementCount([magic('Staff')])).toEqual({ attuned: 0, max: 3 });
      expect(attunementCount([magic('Staff', { attuned: true }), magic('Ring', { attuned: true }), magic('Cloak')]))
        .toEqual({ attuned: 2, max: 3 });
    });
  });

  describe('attuneBlockedReason', () => {
    const three = [
      magic('Ring', { attuned: true }), magic('Cloak', { attuned: true }), magic('Staff', { attuned: true }),
    ];

    it('lets a character attune while under the limit', () => {
      const amulet = magic('Amulet');
      expect(attuneBlockedReason([three[0], three[1], amulet], amulet)).toBeNull();
    });

    it('blocks a fourth item, with the reason', () => {
      const amulet = magic('Amulet');
      expect(attuneBlockedReason([...three, amulet], amulet)).toBe('Already attuned to 3 items. End an attunement first.');
    });

    it('never blocks ending an attunement', () => {
      expect(attuneBlockedReason(three, three[0])).toBeNull();
    });

    it('does not count a dropped attuned line against the limit', () => {
      const amulet = magic('Amulet');
      const inventory = [three[0], three[1], magic('Staff', { attuned: true, status: 'dropped' }), amulet];
      expect(attuneBlockedReason(inventory, amulet)).toBeNull();
    });

    it('blocks an item that needs no attunement, and a dropped one', () => {
      const rope = mundane('Rope');
      const dropped = magic('Amulet', { status: 'dropped' });
      expect(attuneBlockedReason([rope], rope)).toBe(ATTUNEMENT_REFUSALS.notAttunable);
      expect(attuneBlockedReason([dropped], dropped)).toBe(ATTUNEMENT_REFUSALS.dropped);
    });
  });

  describe('withoutAttunement', () => {
    it('takes the flag off a copy and leaves the line alone', () => {
      const ring = magic('Ring', { attuned: true, equipped: true });
      const cleared = withoutAttunement(ring);
      expect('attuned' in cleared).toBeFalse();
      expect(cleared).toEqual(magic('Ring', { equipped: true }));
      expect(ring.attuned).toBeTrue();
    });

    it('hands back a line that was never attuned as it is', () => {
      const rope = mundane('Rope');
      expect(withoutAttunement(rope)).toBe(rope);
    });
  });

  describe('applyAttunement (the endpoint rule, for demo mode)', () => {
    it('attunes to the line at the index and returns a new inventory', () => {
      const inventory = [mundane('Rope'), magic('Staff')];
      const outcome = applyAttunement(inventory, 1, true, 'Staff');
      expect(outcome).toEqual({ ok: true, inventory: [mundane('Rope'), magic('Staff', { attuned: true })] });
      expect(inventory[1].attuned).toBeUndefined(); // input untouched
    });

    it('ends an attunement by removing the flag', () => {
      const outcome = applyAttunement([magic('Staff', { attuned: true })], 0, false, 'Staff');
      expect(outcome.ok).toBeTrue();
      if (outcome.ok) expect('attuned' in outcome.inventory[0]).toBeFalse();
    });

    it('refuses a fourth attunement with 409', () => {
      const inventory = [
        magic('Ring', { attuned: true }), magic('Cloak', { attuned: true }), magic('Staff', { attuned: true }),
        magic('Amulet'),
      ];
      expect(applyAttunement(inventory, 3, true, 'Amulet'))
        .toEqual({ ok: false, status: 409, message: 'Already attuned to 3 items. End an attunement first.' });
      // Ending one of the three is still fine, and so is attuning again to one already attuned.
      expect(applyAttunement(inventory, 0, false, 'Ring').ok).toBeTrue();
      expect(applyAttunement(inventory, 0, true, 'Ring').ok).toBeTrue();
    });

    it('refuses an item that does not require attunement with 400', () => {
      expect(applyAttunement([mundane('Rope')], 0, true, 'Rope'))
        .toEqual({ ok: false, status: 400, message: 'This item does not require attunement.' });
    });

    it('refuses when the line is not the one the caller saw, with 409', () => {
      const inventory = [magic('Staff')];
      const changed = { ok: false as const, status: 409, message: 'Inventory changed. Try again.' };
      expect(applyAttunement(inventory, 0, true, 'Ring')).toEqual(changed);
      expect(applyAttunement(inventory, 4, true, 'Staff')).toEqual(changed);
      expect(applyAttunement(undefined, 0, true, 'Staff')).toEqual(changed);
    });

    it('refuses a dropped item with 409', () => {
      expect(applyAttunement([magic('Staff', { status: 'dropped' })], 0, true, 'Staff'))
        .toEqual({ ok: false, status: 409, message: 'A dropped item cannot be attuned.' });
    });
  });
});
