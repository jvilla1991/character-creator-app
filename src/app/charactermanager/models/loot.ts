/**
 * Post-combat loot types — client mirror of the backend LootView / LootItemView /
 * LootResultView DTOs, plus the paste-JSON import payload for curated loot lists.
 * Coin amounts are in copper; reuse formatCp from shop.ts to render.
 */

import { CuratedLoot } from './curated-loot';
import { PcItem } from './pc';
import { ItemRarity, magicExport, magicFieldsProblem, magicStamp } from './item-rarity';

/** The lowercase inventory categories a custom loot item may carry. */
export const LOOT_ITEM_CATEGORIES: ReadonlyArray<PcItem['category']> =
  ['weapon', 'armor', 'material-component', 'gear', 'transport', 'treasure'];

export interface LootItem {
  id: number;
  catalogItemKey: string | null; // null for custom (free-hand) items
  name: string;                  // resolved: catalog name or custom name
  custom: boolean;
  customNotes: string | null;
  // Custom-item attributes copied from the curated line (absent/null on
  // catalog lines and on legacy pool rows created before the columns existed).
  category?: PcItem['category'] | null;
  unitCostCp?: number | null;
  weight?: number | null;
  bulk?: number | null;           // explicit bulk; null = worked out from the weight
  damage?: string | null;
  armorClass?: string | null;
  qty: number;
  qtyRemaining: number;          // still in the pile — not yet given to a character
  valueCp?: number | null;       // per-unit value (catalog price or custom value); null = unknown
  // Magic items (catalog and custom lines alike); absent = mundane.
  rarity?: ItemRarity | null;
  requiresAttunement?: boolean;
  attunementNote?: string | null;
}

/**
 * Party split phase: DRAFT = the DM's hidden pool; SPLITTING = the party is
 * dividing it; VOTING = the split is locked while every seated character votes.
 */
export type LootPhase = 'DRAFT' | 'SPLITTING' | 'VOTING';

/** A seated character loot can go to. `mine` = the caller's own character. */
export interface LootRecipient {
  participantId: number;
  pcId: number;
  name: string;
  mine: boolean;
}

/** qty of one pool line given to one character. */
export interface LootAllocation {
  participantId: number;
  lootItemId: number;
  qty: number;
}

export interface LootCoinShare {
  participantId: number;
  coinCp: number;
}

/**
 * One character's ballot. vote: null = not voted, true = ✓, false = ✗.
 * pvp only matters on a ✗: null = still deciding, true = PvP, false = just object.
 */
export interface LootBallot {
  participantId: number;
  name: string;
  vote: boolean | null;
  pvp: boolean | null;
  mine: boolean;
}

export interface LootView {
  id: number;
  sessionId: number;
  name: string | null;           // drop label, e.g. the seeding loot list's name
  dropped: boolean;              // false = DM draft, true = the party may split it
  coinCpTotal: number;
  coinCpRemaining: number;       // coins still in the pile
  items: LootItem[];
  phase: LootPhase;
  recipients: LootRecipient[];
  allocations: LootAllocation[];
  coinShares: LootCoinShare[];
  ballots: LootBallot[];         // empty unless VOTING
  majorityNeeded: number;        // ✓ votes needed, once every ballot is settled
}

/** How a split vote ended. DM_* = the DM's override. */
export type LootOutcome = 'APPROVED' | 'PVP' | 'NO_MAJORITY' | 'DM_APPROVED' | 'DM_CANCELLED';

/**
 * The latest split outcome, riding the session snapshot. A new id = a new
 * outcome to announce; createdAt (ISO) lets a late joiner skip stale ones.
 */
export interface LootResultView {
  id: number;
  outcome: LootOutcome;
  lootName: string | null;
  pvpCallers: string[];
  agreeCount: number;
  objectCount: number;
  createdAt: string | null;
}

/**
 * A curated loot list as pasted/shared JSON. Each line is either a catalog
 * reference ("key", an SRD slug) or a custom free-hand item ("name" + optional
 * "notes") — exactly one of the two; qty defaults to 1. Custom items may also
 * carry the attributes a DM grant stamps: "category" (weapon | armor |
 * material-component | gear | transport | treasure), "valueGp" (≥ 0, fractions
 * ok), "weight" (≥ 0, pounds), "bulk" (≥ 0; absent = worked out from the
 * weight), "damage" (weapons) and "armorClass" (armor), and, for a magic
 * item, "rarity" (common | uncommon | rare | very rare | legendary | artifact,
 * however it is cased; normalized to the server's 'VERY_RARE'),
 * "requiresAttunement" (true) and "attunementNote" (who may attune, up to 120
 * characters, only with "requiresAttunement": true).
 * Legacy payloads
 * (key/name/notes/qty + coinGp only) stay valid. coinGp adds to the list's
 * coin pile. Import APPENDS to the existing loot.
 */
export interface LootImportPayload {
  coinGp?: number | null;
  items: Array<{
    key?: string | null;
    name?: string | null;
    notes?: string | null;
    qty?: number | null;
    category?: PcItem['category'] | null;
    valueGp?: number | null;
    weight?: number | null;
    bulk?: number | null;
    damage?: string | null;
    armorClass?: string | null;
    rarity?: string | null;
    requiresAttunement?: boolean | null;
    attunementNote?: string | null;
  }>;
}

/** Serialize a curated loot list into the import format (share/author by example). */
export function toLootImportPayload(loot: CuratedLoot): LootImportPayload {
  return {
    ...(loot.coinCp > 0 ? { coinGp: loot.coinCp / 100 } : {}),
    items: loot.items.map(i => ({
      ...(i.custom
        ? {
            name: i.name,
            ...(i.customNotes ? { notes: i.customNotes } : {}),
            ...(i.category ? { category: i.category } : {}),
            ...(i.unitCostCp != null ? { valueGp: i.unitCostCp / 100 } : {}),
            ...(i.weight != null ? { weight: i.weight } : {}),
            ...(i.bulk != null ? { bulk: i.bulk } : {}),
            ...(i.damage ? { damage: i.damage } : {}),
            ...(i.armorClass ? { armorClass: i.armorClass } : {}),
            ...magicExport(i),
          }
        : { key: i.catalogItemKey }),
      ...(i.qty !== 1 ? { qty: i.qty } : {}),
    })),
  };
}

/**
 * The first field rule one pasted loot line breaks, as a bare sentence (no
 * item name in front), or null when the line is fine. The line must already
 * have exactly one of "key" / "name" — the caller checks that. Shared by
 * {@link parseLootImportPayload} and the live paste check, so both judge a
 * line by the same rules.
 */
export function lootImportItemProblem(item: LootImportPayload['items'][number]): string | null {
  const hasKey = typeof item.key === 'string' && !!item.key.trim();
  if (item.qty != null && (typeof item.qty !== 'number' || item.qty < 1)) {
    return 'qty must be a positive number when present.';
  }
  if (item.notes != null && typeof item.notes !== 'string') {
    return 'notes must be a string when present.';
  }
  const hasAttributes = item.category != null || item.valueGp != null || item.weight != null
    || item.bulk != null || item.damage != null || item.armorClass != null;
  if (hasKey && hasAttributes) {
    return 'category/valueGp/weight/bulk/damage/armorClass apply to custom items only — catalog items take their stats from the catalog.';
  }
  if (hasKey && (item.rarity != null || item.requiresAttunement != null || item.attunementNote != null)) {
    return 'rarity, requiresAttunement and attunementNote apply to custom items only. Catalog items take theirs from the catalog.';
  }
  if (item.category != null
      && !(LOOT_ITEM_CATEGORIES as readonly string[]).includes(item.category)) {
    return 'category must be one of weapon, armor, material-component, gear, transport, treasure.';
  }
  if (item.valueGp != null && (typeof item.valueGp !== 'number' || item.valueGp < 0)) {
    return 'valueGp must be a non-negative number when present.';
  }
  if (item.weight != null && (typeof item.weight !== 'number' || item.weight < 0)) {
    return 'weight must be a non-negative number when present.';
  }
  if (item.bulk != null && (typeof item.bulk !== 'number' || item.bulk < 0)) {
    return 'bulk must be a non-negative number when present.';
  }
  if (item.damage != null && typeof item.damage !== 'string') {
    return 'damage must be a string when present.';
  }
  if (item.armorClass != null && typeof item.armorClass !== 'string') {
    return 'armorClass must be a string when present.';
  }
  // The category stat belongs to its category (no category defaults to gear).
  const effectiveCategory = item.category ?? 'gear';
  if (item.damage != null && item.damage.trim() && effectiveCategory !== 'weapon') {
    return 'damage applies to weapon items only — set "category": "weapon".';
  }
  if (item.armorClass != null && item.armorClass.trim() && effectiveCategory !== 'armor') {
    return 'armorClass applies to armor items only — set "category": "armor".';
  }
  return magicFieldsProblem(item);
}

/**
 * Parse + shape-check pasted loot JSON before it goes anywhere. Returns the
 * payload or a human-readable error (catalog keys are validated server-side,
 * which rejects the whole import naming any unknown ones). The attribute
 * fields are custom-item-only and validated to match the backend's rules, so
 * a doomed import never gets sent.
 */
export function parseLootImportPayload(raw: string): { payload?: LootImportPayload; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: 'Not valid JSON — check for missing quotes, commas, or braces.' };
  }
  const obj = parsed as Partial<LootImportPayload>;
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.items)) {
    return { error: 'The loot needs an "items" array (it may be empty).' };
  }
  if (obj.coinGp != null && (typeof obj.coinGp !== 'number' || obj.coinGp < 0)) {
    return { error: '"coinGp" must be a non-negative number when present.' };
  }
  for (const item of obj.items) {
    const hasKey = !!item && typeof item.key === 'string' && !!item.key.trim();
    const hasName = !!item && typeof item.name === 'string' && !!item.name.trim();
    if (hasKey === hasName) {
      return { error: 'Every item needs either a "key" (an SRD slug like "longsword") or a "name" (a custom item) — not both.' };
    }
    const label = (item.key || item.name || '').trim();
    const problem = lootImportItemProblem(item);
    if (problem) return { error: `"${label}": ${problem}` };
  }
  return {
    payload: {
      coinGp: obj.coinGp ?? null,
      items: obj.items.map(i => ({
        key: typeof i.key === 'string' && i.key.trim() ? i.key.trim() : null,
        name: typeof i.name === 'string' && i.name.trim() ? i.name.trim() : null,
        notes: typeof i.notes === 'string' && i.notes.trim() ? i.notes.trim() : null,
        qty: i.qty ?? null,
        // The attribute fields ride only when present, so a legacy payload
        // normalizes to exactly the legacy shape.
        ...(i.category != null ? { category: i.category } : {}),
        ...(i.valueGp != null ? { valueGp: i.valueGp } : {}),
        ...(i.weight != null ? { weight: i.weight } : {}),
        ...(i.bulk != null ? { bulk: i.bulk } : {}),
        ...(typeof i.damage === 'string' && i.damage.trim() ? { damage: i.damage.trim() } : {}),
        ...(typeof i.armorClass === 'string' && i.armorClass.trim() ? { armorClass: i.armorClass.trim() } : {}),
        // A magic item's fields, each only when set; the rarity in the server's own spelling.
        ...magicStamp(i),
      })),
    },
  };
}
