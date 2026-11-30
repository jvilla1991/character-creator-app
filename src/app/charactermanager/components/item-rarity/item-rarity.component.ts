import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ItemMagic, itemTag } from '../../models/item-rarity';

/**
 * A magic item's rarity tag, with its attunement requirement beside it. The
 * one way an item's rarity is shown, wherever the item is: the shop, the loot
 * pile, the catalog picker and the sheet's inventory.
 *
 * Goes right after the item's name. A mundane item (no rarity, no attunement)
 * renders nothing, and the host element takes no room of its own, so a row
 * without a tag is laid out exactly as it was before this existed.
 *
 * `compact` keeps only the rarity tag, for a row with no room for a sentence;
 * the attunement requirement moves to the tag's tooltip and spoken name.
 */
@Component({
  selector: 'app-item-rarity',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tag(); as t) {
      @if (t.rarity) {
        <span class="rarity-tag" [attr.data-rarity]="t.rarity"
          [attr.title]="compact() && t.attunement ? t.attunement : null">{{ t.rarityLabel }}@if (compact() && t.attunement) {<span class="visually-hidden">, {{ t.attunement }}</span>}</span>
      }
      @if (t.attunement && (!compact() || !t.rarity)) {
        <span class="attunement-note">{{ t.attunement }}</span>
      }
    }
  `,
  styleUrls: ['./item-rarity.component.scss'],
})
export class ItemRarityComponent {
  /** Anything that carries `rarity`, `requiresAttunement` and `attunementNote`. */
  readonly item = input<ItemMagic | null | undefined>(null);
  readonly compact = input(false);

  readonly tag = computed(() => itemTag(this.item()));
}
