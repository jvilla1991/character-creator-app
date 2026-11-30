import { PcItem } from '../models/pc';

// ── Attunement ──────────────────────────────────────────────────────────────
// A character may be attuned to three magic items at once. The server owns the
// rule (the attunement endpoint, and a save with more than three attuned lines
// is refused); these pure helpers count, explain and, in demo mode with no
// server to ask, apply the same rule. Attunement only says which items are
// attuned: what an item does stays in its notes, and no number on the sheet
// moves because of it.

/** How many items a character may be attuned to at once. */
export const MAX_ATTUNED_ITEMS = 3;

/** True for a line the character is attuned to. A dropped line never is. */
export function isAttuned(item: PcItem | null | undefined): boolean {
  return !!item && item.attuned === true && item.status !== 'dropped';
}

/** How many lines the character is attuned to (dropped lines do not count). */
export function attunedCount(inventory: ReadonlyArray<PcItem> | null | undefined): number {
  return (inventory ?? []).filter(isAttuned).length;
}

/** True when the character holds at least one item that requires attunement. */
export function holdsAttunableItem(inventory: ReadonlyArray<PcItem> | null | undefined): boolean {
  return (inventory ?? []).some(i => !!i.requiresAttunement && i.status !== 'dropped');
}

/**
 * The count for the sheet, or null for a character with nothing to attune to,
 * so the sheet shows nothing at all.
 */
export function attunementCount(inventory: ReadonlyArray<PcItem> | null | undefined):
    { attuned: number; max: number } | null {
  return holdsAttunableItem(inventory)
    ? { attuned: attunedCount(inventory), max: MAX_ATTUNED_ITEMS }
    : null;
}

/** Why the attunement endpoint refuses a change, worded as the server words it. */
export const ATTUNEMENT_REFUSALS = {
  notAttunable: 'This item does not require attunement.',
  dropped: 'A dropped item cannot be attuned.',
  full: `Already attuned to ${MAX_ATTUNED_ITEMS} items. End an attunement first.`,
  changed: 'Inventory changed. Try again.',
} as const;

/**
 * Why the character cannot attune to `item` right now, or null when it can.
 * Ending an attunement is always possible, so an attuned line gives null.
 */
export function attuneBlockedReason(inventory: ReadonlyArray<PcItem> | null | undefined,
                                    item: PcItem): string | null {
  if (!item.requiresAttunement) return ATTUNEMENT_REFUSALS.notAttunable;
  if (item.status === 'dropped') return ATTUNEMENT_REFUSALS.dropped;
  if (isAttuned(item)) return null;
  return attunedCount(inventory) >= MAX_ATTUNED_ITEMS ? ATTUNEMENT_REFUSALS.full : null;
}

/** The line without its attunement: what leaves a character's hands is never attuned. */
export function withoutAttunement<T extends PcItem>(item: T): T {
  if (!('attuned' in item)) return item;
  const { attuned: _attuned, ...rest } = item;
  return rest as T;
}

/** What the attunement endpoint answers: the new inventory, or a refusal. */
export type AttunementOutcome =
  | { ok: true; inventory: PcItem[] }
  | { ok: false; status: number; message: string };

/**
 * The attunement endpoint's rule, applied to a copy: attune to, or end the
 * attunement of, the line at `index` in `inventory`. `name` is that line's
 * name as the caller saw it, which guards against the list having changed
 * underneath. Used by demo mode in place of the server; never mutates its input.
 */
export function applyAttunement(inventory: ReadonlyArray<PcItem> | null | undefined, index: number,
                                attuned: boolean, name: string): AttunementOutcome {
  const lines = inventory ?? [];
  const item = lines[index];
  if (!item || item.name !== name) return { ok: false, status: 409, message: ATTUNEMENT_REFUSALS.changed };
  if (!item.requiresAttunement) return { ok: false, status: 400, message: ATTUNEMENT_REFUSALS.notAttunable };
  if (item.status === 'dropped') return { ok: false, status: 409, message: ATTUNEMENT_REFUSALS.dropped };
  if (attuned && !isAttuned(item) && attunedCount(lines) >= MAX_ATTUNED_ITEMS) {
    return { ok: false, status: 409, message: ATTUNEMENT_REFUSALS.full };
  }
  return {
    ok: true,
    inventory: lines.map((line, i) => {
      if (i !== index) return { ...line };
      return attuned ? { ...line, attuned: true } : withoutAttunement({ ...line });
    }),
  };
}
