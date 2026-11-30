import { Component, Input, OnChanges } from '@angular/core';
import { SessionState, ParticipantView } from '../../../models/session';
import { ShopCategory, ShopItem, ShopView, formatCp } from '../../../models/shop';
import { ShopSummary } from '../../../models/curated-shop';
import { PC } from '../../../models/pc';
import { ShopService } from '../../../services/shop.service';
import { CuratedShopService } from '../../../services/curated-shop.service';
import { PCService } from '../../../services/pc.service';
import { NotificationService } from '../../../services/notification.service';
import { FormsModule } from '@angular/forms';
import { ItemRarityComponent } from '../../item-rarity/item-rarity.component';
import { asRarity } from '../../../models/item-rarity';

/**
 * Session Mode shop. The DM activates one weapon shop (Phase 1), types a
 * settlement label, and toggles which roster characters are at it; targeted
 * players see the catalog and buy. Visibility is driven by the session poll
 * (`shopForMe` on the snapshot) — non-targeted players never render this.
 *
 * State stays server-authoritative: a purchase hits the backend (coins deducted
 * + inventory appended on the pc row) and the returned coins/inventory are
 * mirrored into the local PC store. DM open/target/close return the updated shop
 * view directly so the DM's controls respond without waiting for the next poll.
 */
@Component({
    selector: 'app-shop-panel',
    templateUrl: './shop-panel.component.html',
    styleUrls: ['./shop-panel.component.scss'],
    imports: [FormsModule, ItemRarityComponent]
})
export class ShopPanelComponent implements OnChanges {
  @Input() state!: SessionState;

  shop: ShopView | null = null;
  loading = false;
  busyItem: string | null = null; // rowKey of the line mid-purchase

  // DM open-shop form
  settlement = '';
  source: 'standard' | 'curated' = 'standard';
  category: ShopCategory = 'WEAPON';
  curatedShopId: number | null = null;
  curatedShops: ShopSummary[] = [];
  selected: { [pcId: number]: boolean } = {};

  /** Catalog slices a DM can open. */
  readonly categories: ReadonlyArray<{ value: ShopCategory; label: string }> = [
    { value: 'WEAPON', label: 'Weapons' },
    { value: 'ARMOR', label: 'Armor' },
    { value: 'MATERIAL_COMPONENT', label: 'Components' },
    { value: 'GEAR', label: 'Gear' },
    { value: 'TRANSPORT', label: 'Transport' },
  ];

  /** Guards re-fetching the catalog on every 2s poll; only refetch on a real change. */
  private fetchedKey: string | null = null;
  /** Guards re-loading the DM's curated shop list per campaign. */
  private curatedLoadedFor: string | null = null;

  readonly formatCp = formatCp;

  constructor(
    private shopService: ShopService,
    private curatedShopService: CuratedShopService,
    private pcService: PCService,
    private notifications: NotificationService,
  ) {}

  ngOnChanges(): void {
    const s = this.state;
    if (!s) return;
    if (s.shopForMe && s.shopOpen) {
      const key = `${s.sessionId}|${s.shopCategory}`;
      if (key !== this.fetchedKey) {
        this.fetchedKey = key;
        this.fetchShop();
      }
    } else if (!s.shopOpen) {
      this.shop = null;
      this.fetchedKey = null;
    }
    // The DM can activate a pre-built curated shop — load the campaign's list once.
    if (s.dm && `${s.campaignId}` !== this.curatedLoadedFor) {
      this.curatedLoadedFor = `${s.campaignId}`;
      this.curatedShopService.list(s.campaignId).subscribe({
        next: shops => (this.curatedShops = shops),
        error: () => (this.curatedShops = []),
      });
    }
  }

  /** PC combatants the DM may place at a shop (NPCs excluded). */
  get roster(): ParticipantView[] {
    return (this.state?.participants ?? []).filter(p => p.pcId != null && !p.npc);
  }

  get myParticipant(): ParticipantView | null {
    return (this.state?.participants ?? []).find(p => p.ownedByMe && p.pcId != null) ?? null;
  }

  get myPc(): PC | undefined {
    const pcId = this.myParticipant?.pcId;
    return pcId != null ? this.pcService.getPCById(pcId) : undefined;
  }

  /** The buyer's total wealth in copper (same rates as the coin purse). */
  get myCoinsCp(): number {
    const c = this.myPc?.coins;
    if (!c) return 0;
    return (c.cp ?? 0) + (c.sp ?? 0) * 10 + (c.gp ?? 0) * 100;
  }

  canAfford(item: ShopItem): boolean {
    return this.myCoinsCp >= item.costCp;
  }

  detail(item: ShopItem, key: string): string {
    const v = item.details?.[key];
    if (Array.isArray(v)) return v.join(', ');
    return typeof v === 'string' ? v : v != null ? String(v) : '';
  }

  /** The descriptive line under an item, by category. */
  itemMeta(item: ShopItem): string {
    const cat = (item.category || '').toUpperCase();
    let fields: string[];
    if (item.custom) {
      // An item the DM wrote out: its own stat, whatever its category.
      const armorClass = this.detail(item, 'armorClass');
      fields = [this.detail(item, 'damage'), armorClass ? `AC ${armorClass}` : '',
        item.weight != null ? `${item.weight} lb` : ''];
    } else if (cat === 'ARMOR') {
      fields = [this.detail(item, 'armorClass'), this.detail(item, 'armorCategory')];
    } else if (cat === 'MATERIAL_COMPONENT') {
      const consumed = item.details?.['consumedOnCast'] ? 'consumed on cast' : 'reusable';
      fields = [this.detail(item, 'spell'), consumed];
    } else if (cat === 'TRANSPORT') {
      fields = [this.detail(item, 'notes')];   // ride stats, e.g. "Mount — Large, speed 50 ft…"
    } else {
      fields = [this.detail(item, 'damage'), this.detail(item, 'properties')];
    }
    return fields.filter(f => f).join(' · ');
  }

  /**
   * The description under an item: a custom item's own (its requirement and
   * what it does), and a magic item's from the catalog, since what it does is
   * the whole reason to buy it. A mundane catalog line has none here.
   */
  itemNotes(item: ShopItem): string {
    return item.custom || asRarity(item.rarity) ? this.detail(item, 'notes') : '';
  }

  /** A stable id for a row: the shop line when there is one (custom items have no key). */
  rowKey(item: ShopItem): string {
    return item.shopItemId != null ? `line:${item.shopItemId}` : `key:${item.itemKey}`;
  }

  /** Singular label for a category, used in shop headers. */
  categoryLabel(category: string | null | undefined): string {
    switch ((category || '').toUpperCase()) {
      case 'ARMOR': return 'Armor';
      case 'MATERIAL_COMPONENT': return 'Component';
      case 'GEAR': return 'Gear';
      case 'TRANSPORT': return 'Transport';
      default: return 'Weapon';
    }
  }

  // --- DM actions ----------------------------------------------------------

  /** True when the open form has a valid selection to submit. */
  get canOpen(): boolean {
    return this.source === 'standard' || this.curatedShopId != null;
  }

  openShop(): void {
    const pcIds = this.roster.filter(p => this.selected[p.pcId!]).map(p => p.pcId!);
    const settlement = this.settlement.trim();
    const request$ = this.source === 'curated' && this.curatedShopId != null
      ? this.shopService.openCuratedShop(this.state.sessionId, this.curatedShopId, settlement, pcIds)
      : this.shopService.openShop(this.state.sessionId, this.category, settlement, pcIds);

    request$.subscribe({
      next: view => {
        this.shop = view;
        // Force a re-fetch on the next poll regardless of category (curated = null).
        this.fetchedKey = null;
      },
      error: err => this.notifications.notify(this.errMsg(err, 'Could not open the shop. Try again.')),
    });
  }

  /** Heading for an active shop: the curated shop's name, or the standard category. */
  shopTitle(shop: ShopView): string {
    return shop.shopName ? shop.shopName : `${this.categoryLabel(shop.category)} Shop`;
  }

  closeShop(): void {
    this.shopService.closeShop(this.state.sessionId).subscribe({
      next: () => {
        this.shop = null;
        this.fetchedKey = null;
      },
      error: err => this.notifications.notify(this.errMsg(err, 'Could not close the shop. Try again.')),
    });
  }

  isAttendee(pcId: number): boolean {
    return !!this.shop?.attendeePcIds?.includes(pcId);
  }

  toggleAttendee(pcId: number): void {
    const next = new Set(this.shop?.attendeePcIds ?? []);
    next.has(pcId) ? next.delete(pcId) : next.add(pcId);
    this.shopService.setAttendees(this.state.sessionId, Array.from(next)).subscribe({
      next: view => (this.shop = view),
      error: err => this.notifications.notify(this.errMsg(err, 'Could not update who is at the shop. Try again.')),
    });
  }

  // --- player action -------------------------------------------------------

  buy(item: ShopItem): void {
    const pcId = this.myParticipant?.pcId;
    if (pcId == null || this.busyItem) return;
    this.busyItem = this.rowKey(item);
    this.shopService.purchase(this.state.sessionId, pcId, item, 1).subscribe({
      next: res => {
        this.pcService.patchLocalPC(pcId, { coins: res.coins, inventory: res.inventory });
        this.notifications.notify(`Bought ${item.name} for ${this.formatCp(item.costCp)}.`);
        this.busyItem = null;
      },
      error: err => {
        this.busyItem = null;
        this.notifications.notify(this.errMsg(err, `Could not buy ${item.name}. Try again.`));
      },
    });
  }

  // --- helpers -------------------------------------------------------------

  private fetchShop(): void {
    this.loading = true;
    this.shopService.getShop(this.state.sessionId).subscribe({
      next: view => {
        this.shop = view;
        this.loading = false;
      },
      error: () => {
        this.shop = null;
        this.loading = false;
      },
    });
  }

  private errMsg(err: unknown, fallback: string): string {
    // HttpErrorResponse in real mode; a plain Error in demo mode.
    const e = err as { status?: number; error?: { message?: string } } | null;
    if (e?.status === 409) return 'Not enough coin for that purchase.';
    if (e?.status === 403) return 'That character isn’t at this shop.';
    return e?.error?.message || fallback;
  }

  trackByKey(_: number, item: ShopItem): string {
    return this.rowKey(item);
  }
}
