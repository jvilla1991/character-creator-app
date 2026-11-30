import { ChangeDetectionStrategy, Component, OnInit, computed, output, input, signal } from '@angular/core';
import { PcItem } from '../../models/pc';
import { CatalogItem, ShopCategory, categoryLabelFor, formatCp } from '../../models/shop';
import { ShopService } from '../../services/shop.service';
import { environment } from '../../../../environments/environment';
import { AuthoredItem } from './authored-item';
import { FormsModule } from '@angular/forms';
import { JsonImportComponent, JsonImportConfirmed } from '../json-import/json-import.component';
import { ItemRarityComponent } from '../item-rarity/item-rarity.component';
import {
  ATTUNEMENT_NOTE_MAX, ITEM_RARITIES, ItemRarity, RarityFilter, isArtifact, magicStamp, matchesRarity, raritiesIn,
  rarityLabel,
} from '../../models/item-rarity';

/**
 * The one shared "author an item" form: a tabbed composer (Catalog / Custom,
 * plus an opt-in JSON tab) used everywhere a DM creates an item line —
 * granting into an inventory, prepping a curated loot list, or adding to a
 * live session pool. The catalog tab picks a real SRD item by category/search;
 * the custom tab is free-hand homebrew with the full attribute set (category,
 * value in gold, weight, bulk, the category stat — weapon damage or armor class —
 * and notes). Emits a neutral {@link AuthoredItem}; each host maps it onto its
 * own wire call, so this component owns no persistence. Demo mode has no
 * catalog, so the catalog tab is not offered there.
 *
 * A catalog list that holds magic items shows each one's rarity and gets a
 * rarity filter under the search; a list of mundane items looks as it always
 * did. A shop never sells an artifact, so a host that stocks a shop sets
 * `forShop` and artifacts are left out of its list. The custom tab can make a
 * magic item too: a rarity, whether it requires attunement, and who may attune.
 *
 * The JSON tab (hosts opt in with `jsonTab`) takes pasted item lines in the
 * curated-loot import format — the shared JsonImportComponent checks them as
 * they are pasted — and emits them together through `itemsAuthored`, so a
 * host can save the whole paste in one go.
 */
@Component({
    selector: 'app-item-composer',
    templateUrl: './item-composer.component.html',
    styleUrls: ['./item-composer.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, JsonImportComponent, ItemRarityComponent]
})
export class ItemComposerComponent implements OnInit {
  /** Label for the confirm button (hosts read differently: Add / Grant). */
  readonly confirmLabel = input('Add');
  /** Whether a Cancel button renders (embedded always-open hosts hide it). */
  readonly cancellable = input(true);
  /** Whether a quantity is asked for. A shop has unlimited stock, so its editor hides it. */
  readonly showQty = input(true);
  /** What the gold field means to the host: an item's value, or a shop's price. */
  readonly valueLabel = input('Value (gp)');
  /** The item is going on a shop's shelf. Artifacts are never for sale, so the
   *  catalog list leaves them out and the custom form does not offer the rarity. */
  readonly forShop = input(false);

  /** Whether the JSON tab is offered (paste many item lines at once). A host
   *  that turns it on must listen to `itemsAuthored`. */
  readonly jsonTab = input(false);

  /** The authored item — catalog pick (full CatalogItem) or custom line. */
  readonly itemAuthored = output<AuthoredItem>();
  /** Every line of a JSON paste, in the order written — emitted once, as one
   *  batch, so the host can save them together instead of racing N saves. */
  readonly itemsAuthored = output<AuthoredItem[]>();
  /** The Cancel button (only when `cancellable`). */
  readonly cancelled = output<void>();

  constructor(private shopService: ShopService) {}

  readonly demoMode = environment.demoMode;
  readonly categories: ShopCategory[] = ['WEAPON', 'ARMOR', 'MATERIAL_COMPONENT', 'GEAR', 'TRANSPORT'];
  readonly categoryLabelFor = categoryLabelFor;
  readonly formatCp = formatCp;
  readonly rarityLabel = rarityLabel;

  tab: 'catalog' | 'custom' | 'json' = 'catalog';

  // Catalog tab
  catalogCategory: ShopCategory = 'WEAPON';
  // Signals: written from the catalog HTTP callback, which never marks an OnPush view.
  readonly catalogItems = signal<CatalogItem[]>([]);
  catalogSearch = '';
  catalogSelectedKey: string | null = null;
  catalogQty = 1;
  readonly loadingCatalog = signal(false);
  /** The loaded list as this host may offer it: a shop's list has no artifacts. */
  readonly offeredCatalog = computed(() =>
    this.forShop() ? this.catalogItems().filter(i => !isArtifact(i)) : this.catalogItems());
  /** The rarities in the offered list. Empty = no magic items, so no filter is shown. */
  readonly rarityOptions = computed(() => raritiesIn(this.offeredCatalog()));
  rarityFilter: RarityFilter = 'ALL';

  // Custom tab
  customName = '';
  customCategory: PcItem['category'] = 'gear';
  customQty = 1;
  customValueGp: number | null = null;   // value in gold (host converts to copper)
  customWeight: number | null = null;    // pounds (feeds bulk in slot campaigns)
  customBulk: number | null = null;      // explicit bulk; blank = worked out from the weight
  customDamage = '';                     // weapons, e.g. "1d8 slashing"
  customArmorClass = '';                 // armor, e.g. "14 + Dex modifier (max 2)"
  customNotes = '';
  customRarity: ItemRarity | '' = '';    // '' = an ordinary item
  customRequiresAttunement = false;
  customAttunementNote = '';             // who may attune, e.g. "by a wizard"
  readonly attunementNoteMax = ATTUNEMENT_NOTE_MAX;
  /** The rarities the custom form offers: all six, or five for a shop. */
  readonly customRarities = computed(() =>
    this.forShop() ? ITEM_RARITIES.filter(r => r !== 'ARTIFACT') : ITEM_RARITIES);

  ngOnInit(): void {
    if (this.demoMode) {
      this.tab = 'custom';               // the demo has no catalog to browse
    } else {
      this.loadCatalog();
    }
  }

  setTab(tab: 'catalog' | 'custom' | 'json'): void {
    this.tab = tab;
    if (tab === 'catalog' && !this.catalogItems().length) this.loadCatalog();
  }

  loadCatalog(): void {
    this.loadingCatalog.set(true);
    this.catalogSelectedKey = null;
    this.shopService.getCatalog(this.catalogCategory).subscribe({
      next: items => { this.catalogItems.set(items); this.loadingCatalog.set(false); this.keepRarityFilter(); },
      error: () => { this.catalogItems.set([]); this.loadingCatalog.set(false); this.keepRarityFilter(); },
    });
  }

  /** The offered list, narrowed by the search box and the rarity filter together. */
  get filteredCatalog(): CatalogItem[] {
    const q = this.catalogSearch.trim().toLowerCase();
    return this.offeredCatalog().filter(i =>
      matchesRarity(i, this.rarityFilter) && (!q || i.name.toLowerCase().includes(q)));
  }

  /** A newly loaded list may not have the rarity that was picked (or any magic
   *  items at all, which hides the filter): fall back to showing everything. */
  private keepRarityFilter(): void {
    const options = this.rarityOptions();
    const stillOffered = this.rarityFilter === 'ALL'
      || (options.length > 0 && (this.rarityFilter === 'MUNDANE' || options.includes(this.rarityFilter)));
    if (!stillOffered) this.rarityFilter = 'ALL';
  }

  /** The filter changed: a picked item it now hides is no longer picked. */
  onRarityFilterChange(): void {
    if (this.catalogSelectedKey && !this.filteredCatalog.some(i => i.itemKey === this.catalogSelectedKey)) {
      this.catalogSelectedKey = null;
    }
  }

  /** The price and bulk beside a catalog item. An artifact has no price, so none is shown. */
  optionMeta(item: CatalogItem): string {
    const bulk = `${item.bulk} bulk`;
    return isArtifact(item) ? bulk : `${formatCp(item.costCp)} · ${bulk}`;
  }

  /** A tidy display label for an item's category (shared with the inventory list). */
  categoryLabel(category: PcItem['category']): string {
    switch (category) {
      case 'weapon': return 'Weapon';
      case 'armor': return 'Armor';
      case 'material-component': return 'Material';
      case 'gear': return 'Gear';
      case 'transport': return 'Transport';
      case 'treasure': return 'Treasure';
      default: return category;
    }
  }

  /** Emit the selected catalog item (the full CatalogItem rides along). */
  confirmCatalog(): void {
    const item = this.offeredCatalog().find(i => i.itemKey === this.catalogSelectedKey);
    if (!item) return;
    const qty = Math.max(1, Math.floor(this.catalogQty || 1));
    this.itemAuthored.emit({ kind: 'catalog', item, qty });
    this.reset();
  }

  /**
   * Emit a free-hand custom line. Value/weight are included only when set and
   * non-negative; the category stat rides only with its category (weapon
   * damage / armor AC), mirroring what the backend accepts. A rarity and
   * attunement ride only when chosen, and the restriction only with attunement.
   */
  confirmCustom(): void {
    const name = this.customName.trim();
    if (!name) return;
    const authored: AuthoredItem = {
      kind: 'custom',
      name,
      category: this.customCategory,
      qty: Math.max(1, Math.floor(this.customQty || 1)),
    };
    if (this.customValueGp != null && this.customValueGp >= 0) authored.valueGp = this.customValueGp;
    if (this.customWeight != null && this.customWeight >= 0) authored.weight = this.customWeight;
    if (this.customBulk != null && this.customBulk >= 0) authored.bulk = this.customBulk;
    const damage = this.customDamage.trim();
    if (this.customCategory === 'weapon' && damage) authored.damage = damage;
    const armorClass = this.customArmorClass.trim();
    if (this.customCategory === 'armor' && armorClass) authored.armorClass = armorClass;
    const notes = this.customNotes.trim();
    if (notes) authored.notes = notes;
    // A shop never sells an artifact, whatever the field was left holding.
    if (this.customRarity && !(this.forShop() && this.customRarity === 'ARTIFACT')) {
      authored.rarity = this.customRarity;
    }
    if (this.customRequiresAttunement) {
      authored.requiresAttunement = true;
      const restriction = this.customAttunementNote.trim().slice(0, ATTUNEMENT_NOTE_MAX);
      if (restriction) authored.attunementNote = restriction;
    }
    this.itemAuthored.emit(authored);
    this.reset();
  }

  /**
   * The JSON tab's paste passed its check: emit every line as one batch, in
   * the order written. The paste box has already looked each catalog "key" up
   * (the lookup the Catalog tab does by hand) and hands the items over, so a
   * key that is not there cannot reach this point — it is skipped defensively.
   */
  onJsonConfirmed(confirmed: JsonImportConfirmed): void {
    const authored: AuthoredItem[] = [];
    for (const line of confirmed.loot?.items ?? []) {
      const qty = Math.max(1, Math.floor(line.qty ?? 1));
      if (line.key) {
        const item = confirmed.catalog.get(line.key);
        if (item) authored.push({ kind: 'catalog', item, qty });
        continue;
      }
      const category = line.category ?? 'gear';
      const custom: AuthoredItem = { kind: 'custom', name: line.name ?? '', category, qty, ...magicStamp(line) };
      if (line.valueGp != null) custom.valueGp = line.valueGp;
      if (line.weight != null) custom.weight = line.weight;
      if (line.bulk != null) custom.bulk = line.bulk;
      if (category === 'weapon' && line.damage) custom.damage = line.damage;
      if (category === 'armor' && line.armorClass) custom.armorClass = line.armorClass;
      if (line.notes) custom.notes = line.notes;
      authored.push(custom);
    }
    if (!authored.length) return;
    this.itemsAuthored.emit(authored);
    this.reset();
  }

  cancel(): void {
    this.reset();
    this.cancelled.emit();
  }

  private reset(): void {
    this.tab = this.demoMode ? 'custom' : 'catalog';
    this.catalogSearch = '';
    this.rarityFilter = 'ALL';
    this.catalogSelectedKey = null;
    this.catalogQty = 1;
    this.customName = '';
    this.customCategory = 'gear';
    this.customQty = 1;
    this.customValueGp = null;
    this.customWeight = null;
    this.customBulk = null;
    this.customDamage = '';
    this.customArmorClass = '';
    this.customNotes = '';
    this.customRarity = '';
    this.customRequiresAttunement = false;
    this.customAttunementNote = '';
  }
}
