import { PcItem } from '../models/pc';

// ── What can be equipped ─────────────────────────────────────────────────────
// `equipped` is a display flag on an inventory line (only equipped armor feeds
// a number, see armor-math.ts). The Inventory panel offers Equip on a line only
// when wearing or wielding it makes sense, so a potion or a set of tools does
// not get the button.
//
// Neither the catalog nor a line says what kind of gear it is: weapons and
// armor have their own categories, but everything else is plain 'gear', which
// covers a cloak and a rope alike, and the starting kit of an older character
// lists its armor and shield as 'gear' too. So gear is judged by name: it can
// be equipped unless the name says it is used up, worked with or only carried.
// A wrong "yes" leaves a button nobody needs; a wrong "no" would take a real
// action away, so the list holds only the clear cases.

/** Gear that is used up, worked with or only carried: never worn or wielded. */
const NOT_WORN = new RegExp('\\b(' + [
  'potions?', 'elixirs?', 'philters?', 'scrolls?', 'oils?', 'antitoxin', 'acid', "alchemist's fire",
  'holy water', 'poisons?', 'tools?', 'kits?', 'supplies', 'rations?', 'waterskins?', 'ropes?',
  'torch(?:es)?', 'candles?', 'lanterns?', 'lamps?', 'tinderbox(?:es)?', 'bedrolls?', 'blankets?',
  'tents?', 'packs?', 'backpacks?', 'sacks?', 'flasks?', 'vials?', 'bottles?', 'ink', 'paper',
  'parchment', 'books?', 'spellbooks?', 'chalk', 'pitons?', 'crowbars?', 'caltrops', 'ball bearings',
  'soap', 'arrows?', 'bolts?', 'bullets?', 'ammunition',
].join('|') + ')\\b', 'i');

/**
 * Whether Equip (or Unequip) is offered on this line.
 *
 * - A line that is equipped can always be unequipped, whatever it is.
 * - A dropped line is not held, so it cannot be equipped.
 * - Weapons and armor can. Spell components, mounts and vehicles, treasure and
 *   any category this client does not know cannot.
 * - Gear can when it requires attunement (it is worn or held), and otherwise
 *   unless its name marks it as something used up or worked with.
 */
export function canEquip(item: PcItem): boolean {
  if (item.equipped) return true;
  if (item.status === 'dropped') return false;
  switch (item.category) {
    case 'weapon':
    case 'armor':
      return true;
    case 'gear':
      return !!item.requiresAttunement || !NOT_WORN.test(item.name ?? '');
    default:
      return false;
  }
}
