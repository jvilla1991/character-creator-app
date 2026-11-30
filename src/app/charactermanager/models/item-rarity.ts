/**
 * Magic item rarity and attunement: the three fields the backend puts on a
 * catalog item, a shop line, a loot line and an owned inventory line, and the
 * one place that turns them into words. Every screen that shows an item reads
 * them through {@link itemTag}, so the shop, the loot pile and the sheet always
 * say the same thing.
 *
 * A mundane item has no rarity (null or absent) and needs no attunement; an
 * older backend sends none of the three fields, which reads the same way.
 */

export type ItemRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'VERY_RARE' | 'LEGENDARY' | 'ARTIFACT';

/** Every rarity, from the most common to the rarest. */
export const ITEM_RARITIES: ReadonlyArray<ItemRarity> =
  ['COMMON', 'UNCOMMON', 'RARE', 'VERY_RARE', 'LEGENDARY', 'ARTIFACT'];

/** The three fields as they arrive, on whatever carries them. */
export interface ItemMagic {
  rarity?: string | null;
  requiresAttunement?: boolean | null;
  attunementNote?: string | null;
}

/**
 * The rarity a value names, or null when it names none. Forgiving about how it
 * is written ("very rare", "Very-Rare", "VERY_RARE"), so a hand-written value
 * and the server's own read the same.
 */
export function asRarity(value: unknown): ItemRarity | null {
  if (typeof value !== 'string') return null;
  const canonical = value.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return (ITEM_RARITIES as readonly string[]).includes(canonical) ? canonical as ItemRarity : null;
}

/** 'VERY_RARE' reads 'Very Rare'; no rarity reads as nothing. */
export function rarityLabel(rarity: string | null | undefined): string {
  const known = asRarity(rarity);
  if (!known) return '';
  return known.split('_').map(word => word[0] + word.slice(1).toLowerCase()).join(' ');
}

/**
 * 'Requires attunement', followed by the restriction when there is one
 * ('Requires attunement by a Sorcerer, Warlock, or Wizard'). Empty for an item
 * that needs no attunement, whatever the note says.
 */
export function attunementLabel(requiresAttunement: boolean | null | undefined,
                                note?: string | null): string {
  if (!requiresAttunement) return '';
  const restriction = (note ?? '').trim();
  return restriction ? `Requires attunement ${restriction}` : 'Requires attunement';
}

/** What an item's tag says, in parts and as one line. */
export interface ItemTag {
  rarity: ItemRarity | null;
  /** 'Very Rare', or '' without a rarity. */
  rarityLabel: string;
  /** 'Requires attunement by a wizard', or '' when none is needed. */
  attunement: string;
  /** Both, as one line: 'Very Rare · Requires attunement by a wizard'. */
  text: string;
}

/**
 * The tag for an item, or null for a mundane one that needs no attunement, so
 * a caller shows nothing at all for it.
 */
export function itemTag(item: ItemMagic | null | undefined): ItemTag | null {
  if (!item) return null;
  const rarity = asRarity(item.rarity);
  const label = rarityLabel(rarity);
  const attunement = attunementLabel(item.requiresAttunement, item.attunementNote);
  if (!rarity && !attunement) return null;
  return { rarity, rarityLabel: label, attunement, text: [label, attunement].filter(Boolean).join(' · ') };
}

export function isArtifact(item: ItemMagic | null | undefined): boolean {
  return asRarity(item?.rarity) === 'ARTIFACT';
}

/**
 * The fields to stamp on a line made from `item`, holding only what has a
 * value: a mundane item gives an empty object, so its line is exactly what it
 * was before these fields existed. The restriction rides only with
 * `requiresAttunement`, the way the server stores it.
 */
export function magicStamp(item: ItemMagic | null | undefined): {
  rarity?: ItemRarity;
  requiresAttunement?: true;
  attunementNote?: string;
} {
  const rarity = asRarity(item?.rarity);
  const needsAttunement = !!item?.requiresAttunement;
  const note = (item?.attunementNote ?? '').trim();
  return {
    ...(rarity ? { rarity } : {}),
    ...(needsAttunement ? { requiresAttunement: true as const } : {}),
    ...(needsAttunement && note ? { attunementNote: note } : {}),
  };
}

/** A choice in a rarity filter: everything, the mundane items, or one rarity. */
export type RarityFilter = 'ALL' | 'MUNDANE' | ItemRarity;

/**
 * The rarities that appear in a list, in rarity order. Empty for a list with
 * no magic items, which is how a picker knows to hide its filter.
 */
export function raritiesIn(items: ReadonlyArray<ItemMagic>): ItemRarity[] {
  const present = new Set(items.map(i => asRarity(i.rarity)));
  return ITEM_RARITIES.filter(r => present.has(r));
}

export function matchesRarity(item: ItemMagic, filter: RarityFilter): boolean {
  if (filter === 'ALL') return true;
  const rarity = asRarity(item.rarity);
  return filter === 'MUNDANE' ? rarity === null : rarity === filter;
}

// ── Custom items: the three fields as a DM writes them ──────────────────────

/** The longest restriction a custom item may carry ('by a Sorcerer, Warlock, or Wizard'). */
export const ATTUNEMENT_NOTE_MAX = 120;

/** A rarity the way it is written in pasted JSON: 'very rare'. Reads back through {@link asRarity}. */
export function rarityWord(rarity: string | null | undefined): string {
  return rarityLabel(rarity).toLowerCase();
}

/**
 * The first rule the three fields break on a hand-written item (a pasted JSON
 * line), as a bare sentence, or null when they are fine. A field that is null,
 * absent or (for the two texts) blank is not there. Shared by the loot and the shop parsers and the live
 * paste check, so all three judge a line the same way.
 */
export function magicFieldsProblem(item: {
  rarity?: unknown; requiresAttunement?: unknown; attunementNote?: unknown;
}): string | null {
  const blankRarity = typeof item.rarity === 'string' && !item.rarity.trim();
  if (item.rarity != null && !blankRarity && !asRarity(item.rarity)) {
    return `rarity must be one of ${ITEM_RARITIES.map(rarityWord).join(', ')}.`;
  }
  if (item.requiresAttunement != null && typeof item.requiresAttunement !== 'boolean') {
    return 'requiresAttunement must be true or false when present.';
  }
  if (item.attunementNote != null) {
    if (typeof item.attunementNote !== 'string') return 'attunementNote must be a string when present.';
    const note = item.attunementNote.trim();
    if (note.length > ATTUNEMENT_NOTE_MAX) {
      return `attunementNote must be ${ATTUNEMENT_NOTE_MAX} characters or fewer.`;
    }
    if (note && item.requiresAttunement !== true) {
      return 'attunementNote needs "requiresAttunement": true.';
    }
  }
  return null;
}

/** The three fields as pasted JSON shows them ('very rare'), holding only what has a value. */
export function magicExport(item: ItemMagic | null | undefined): {
  rarity?: string;
  requiresAttunement?: true;
  attunementNote?: string;
} {
  const { rarity, ...attunement } = magicStamp(item);
  return { ...(rarity ? { rarity: rarityWord(rarity) } : {}), ...attunement };
}
