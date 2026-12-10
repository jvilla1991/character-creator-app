import {
  ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, Injector, Input, afterNextRender, inject, output,
} from '@angular/core';
import { AdjustableStat } from '../../../../models/stat-adjustment';
import { PC, PcItem } from '../../../../models/pc';
import { formatCp, SellRequest } from '../../../../models/shop';
import { AuthoredItem, pcItemFromAuthored } from '../../../item-composer/authored-item';
import { withRecomputedAc } from '../../../../utils/armor-math';
import { legacyEquipmentLines } from '../../../../utils/legacy-equipment';
import {
  ENCUMBERED_PENALTY,
  isEncumbered,
  itemBulk,
  slotCapacity,
  usedSlots,
} from '../../../../utils/slot-inventory';
import { isSupplyItem } from '../../../../utils/survival';
import { attuneBlockedReason, attunementCount, isAttuned } from '../../../../utils/attunement';
import { canEquip } from '../../../../utils/equippable';
import { ActionMenuComponent, ActionMenuItem } from '../../../action-menu/action-menu.component';
import { ItemComposerComponent } from '../../../item-composer/item-composer.component';
import { GiveItemModalComponent } from './give-item-modal.component';
import { InventoryTransferResult } from '../../../../services/inventory-transfer.service';
import { ItemRarityComponent } from '../../../item-rarity/item-rarity.component';

/**
 * Displays and manages everything a character carries: the structured
 * inventory (`pc.inventory` — shop purchases, DM grants, loot) followed by the
 * starting equipment the creation wizard wrote to the legacy `pc.weapons` /
 * `pc.gear` arrays, shown as ordinary lines (see legacy-equipment.ts). The
 * owner — or a DM via the cross-link — manages what is already owned:
 * equip/unequip, drop a whole stack (all of it at once), pick a dropped stack
 * back up, or discard it one unit at a time. The first such edit folds the
 * legacy lines into `pc.inventory` for good and empties the legacy arrays. The
 * panel itself never adds items; a DM grant goes out through `itemGranted`.
 *
 * The list is shown in groups (equipped, carried, dropped) and each row has
 * one action in sight: Equip / Unequip on what can be worn or wielded, Pick up
 * on a dropped line. Everything else (Sell, Attune, Give, Drop, Discard) is in
 * the row's menu, so the destructive ones are never one stray tap away. The
 * grouping is display only: the stored order never changes.
 *
 * Mirrors {@link CoinPurseComponent}: emits a modified PC via `pcChange` when
 * `editable`; read-only otherwise (e.g. the in-session embed). `equipped` is a
 * display flag only — it does not recompute AC or any derived stat.
 *
 * A line that requires attunement gets an Attune / End attunement button for
 * whoever may edit the inventory. The panel only asks (`attunementRequested`):
 * the host calls the attunement endpoint, which owns the three-item limit.
 */
/** How long a Give or Sell waits for the starting-gear fold-in save before giving up. */
const PENDING_FOLD_MS = 10_000;

/** How long focus waits for a saved change to come back and re-draw the row. */
const REFOCUS_MS = 5_000;

/** A line as shown: the item and its position in `items`, which is what every
 *  index-based edit takes (the groups below re-order the display only). */
export interface InventoryRow {
  item: PcItem;
  index: number;
}

export interface InventoryGroup {
  key: 'equipped' | 'carried' | 'dropped';
  title: string;
  rows: InventoryRow[];
}

/** What a row's button or menu item asks for. */
export type InventoryRowAction =
  'equip' | 'pickUp' | 'sell' | 'attune' | 'give' | 'drop' | 'discard';

const MENU_ICONS = {
  sell: 'M2.5 8a5.5 5.5 0 1011 0a5.5 5.5 0 10-11 0M5.6 8a2.4 2.4 0 104.8 0a2.4 2.4 0 10-4.8 0',
  attune: 'M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z',
  give: 'M2 8h9.5M8 4.5L11.5 8 8 11.5M14 3v10',
  drop: 'M8 2.5V11M4.5 7.5L8 11l3.5-3.5M3 13.5h10',
  discard: 'M3 4h10M6 4V2.5A.5.5 0 016.5 2h3a.5.5 0 01.5.5V4M4.5 4l.7 9a1 1 0 001 .9h3.6a1 1 0 001-.9l.7-9',
};

/** What the panel asks its host to do to an attunement: the line's position in
 *  `pc.inventory` (what the server addresses), whether to attune or end it, and
 *  the line's name, which the server checks against that position. */
export interface AttunementRequest {
  index: number;
  attuned: boolean;
  name: string;
}

@Component({
    selector: 'app-inventory-panel',
    templateUrl: './inventory-panel.component.html',
    styleUrls: ['./inventory-panel.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ItemComposerComponent, GiveItemModalComponent, ItemRarityComponent, ActionMenuComponent]
})
export class InventoryPanelComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  /** A setter so a Give or Sell that had to wait for the starting-gear fold-in
   *  can resume the moment the saved character comes back (see foldThen). */
  @Input()
  get pc(): PC { return this._pc; }
  set pc(value: PC) {
    this._pc = value;
    this.resumePending();
    this.restoreFocus();
  }
  private _pc!: PC;
  /** When true, shows the manage controls (equip / reduce qty / drop) and emits pcChange. */
  @Input() editable = false;
  @Input() giveAllowed = false;
  readonly inventoryTransferred = output<InventoryTransferResult>();
  giveSelection: { pc: PC; index: number } | null = null;
  transferMessage = '';

  openGive(item: PcItem): void {
    if (!this.editable || !this.giveAllowed || item.status === 'dropped') return;
    const index = (this.pc.inventory ?? []).indexOf(item);
    if (index < 0) {
      // A starting-gear line is not in pc.inventory yet, and the transfer
      // endpoint addresses an item by its position there — fold it in first.
      this.transferMessage = '';
      this.foldThen('give', item);
      return;
    }
    this.transferMessage = '';
    this.giveSelection = { pc: structuredClone(this.pc), index };
  }

  /** A Give or Sell clicked on a starting-gear line, waiting for the fold-in
   *  save: what was asked, where the line sits in `items`, its name (a sanity
   *  check), and a deadline so a save that failed cannot act much later. */
  private pending: { action: 'give' | 'sell'; at: number; name: string; until: number } | null = null;

  /** Starting gear lives in the legacy arrays until the first inventory edit,
   *  but Give and Sell address an item by its position in pc.inventory. Fold
   *  the legacy lines in (an ordinary save through pcChange) and carry on with
   *  `action` when the saved character comes back — see resumePending. */
  private foldThen(action: 'give' | 'sell', item: PcItem): void {
    const at = this.items.indexOf(item);
    if (at < 0) return;
    this.pending = { action, at, name: item.name, until: Date.now() + PENDING_FOLD_MS };
    this.emit(this.items.map(i => ({ ...i })));
  }

  private resumePending(): void {
    const pending = this.pending;
    if (!pending) return;
    if (Date.now() > pending.until) { this.pending = null; return; }
    // Still unfolded: this is some other update (a session poll, say) that
    // arrived before the save did. Keep waiting.
    if (this._pc?.weapons?.length || this._pc?.gear?.length) return;
    this.pending = null;
    const line = this.items[pending.at];
    if (!line || line.name !== pending.name) return;
    if (pending.action === 'give') this.openGive(line);
    else this.sell(pending.at);
  }

  onTransferred(result: InventoryTransferResult): void {
    this.giveSelection = null;
    this.transferMessage = 'Item transferred.';
    this.inventoryTransferred.emit(result);
  }
  /** True while a shop is open and this PC is targeted — reveals the Sell button. */
  @Input() shopOpenForMe = false;
  /** True when the PC's campaign runs Darker Dungeons slot-based inventory —
   *  the header shows slots used vs capacity and an Encumbered badge instead
   *  of raw weight, and each line shows its bulk. Display-only: the encumbered
   *  state is computed live and never written into pc.conditions. */
  @Input() slotInventory = false;
  /** The slot capacity opens its breakdown. Off for a follower, which has no
   *  stored lines. */
  @Input() breakdownEnabled = false;
  /** The viewer may change the lines in that breakdown (the DM, or the owner of
   *  a character that is in no campaign). Only changes the affordance here. */
  @Input() canAdjust = false;
  /** Anyone clicked the slot capacity — the parent opens the breakdown dialog. */
  readonly breakdownRequested = output<AdjustableStat>();
  /** DM cross-link: reveals the "Grant item" control. Distinct from `editable`
   *  (which also drives the in-session sell/equip embed). */
  @Input() addAllowed = false;
  readonly pcChange = output<PC>();
  /** Player sells some (or all) of a line; the host owns the actual sell
   *  transaction (it needs the session/shop context this panel doesn't have).
   *  `index` is the line's position in `pc.inventory`, which is what the server
   *  addresses — not its position in the list shown here (supplies are hidden). */
  readonly sellRequested = output<SellRequest>();
  /** Whether attunement can be changed here at all. Off for a follower, which
   *  is not a character and has no attunement endpoint. */
  @Input() attuneAllowed = true;
  /** An attunement change is on its way to the server; the buttons wait. */
  @Input() attuneBusy = false;
  /** Attune to a line, or end its attunement. The host owns the request. */
  readonly attunementRequested = output<AttunementRequest>();
  /** DM grants this (already-denormalized) item; emitted as a bare payload so the
   *  host can route it through GrantService's refetch-merge-save rather than
   *  PUTting this panel's possibly-stale PC copy. */
  readonly itemGranted = output<PcItem>();
  /** DM grants several items at once (a JSON paste). One event for the whole
   *  batch so the host does a single refetch-merge-save — one save per item
   *  would race, and the last save would wipe out the others. */
  readonly itemsGranted = output<PcItem[]>();

  readonly formatCp = formatCp;

  /** The lines shown/managed here: everything in `pc.inventory` except travel
   *  supplies (the Supplies pane owns those), FOLLOWED BY the legacy starting
   *  equipment as inventory lines. Legacy lines go last so the position of every
   *  real inventory line is the same as before they were listed. Index-based
   *  edits below run over this merged list and re-merge the supply lines in
   *  {@link emit}, so supplies are never dropped.
   *
   *  Memoized on the three source arrays: the legacy lines are built objects,
   *  and the template tracks rows by identity, so a fresh list per read would
   *  re-create those rows on every change-detection pass. Keyed on the arrays
   *  rather than the PC because hosts hand over a new PC object for unrelated
   *  changes (HP, conditions) while the arrays themselves stay the same. */
  get items(): PcItem[] {
    const pc = this.pc;
    const src = this.itemsSource;
    if (!src || src.inventory !== pc?.inventory || src.weapons !== pc?.weapons || src.gear !== pc?.gear) {
      this.itemsSource = { inventory: pc?.inventory, weapons: pc?.weapons, gear: pc?.gear };
      this.itemsMemo = [
        ...(pc?.inventory ?? []).filter(i => !isSupplyItem(i)),
        ...(pc ? legacyEquipmentLines(pc) : []),
      ];
    }
    return this.itemsMemo;
  }
  private itemsSource: Pick<PC, 'inventory' | 'weapons' | 'gear'> | null = null;
  private itemsMemo: PcItem[] = [];

  /**
   * The list as shown: what is equipped first (the question asked mid-fight),
   * then what is carried, then what was dropped. Each row keeps its position in
   * `items`, and the order inside a group is the stored order. Empty groups are
   * left out, so a character with nothing equipped or dropped gets one group.
   */
  get groups(): InventoryGroup[] {
    const groups: InventoryGroup[] = [
      { key: 'equipped', title: 'Equipped', rows: [] },
      { key: 'carried', title: 'Carried', rows: [] },
      { key: 'dropped', title: 'Dropped', rows: [] },
    ];
    this.items.forEach((item, index) => {
      const at = item.status === 'dropped' ? 2 : item.equipped ? 0 : 1;
      groups[at].rows.push({ item, index });
    });
    return groups.filter(g => g.rows.length);
  }

  // ── Row actions: one in sight, the rest in the row's menu ─────────────────

  /** The one button a row shows: Pick up on a dropped line, Equip / Unequip on
   *  what can be worn or wielded, and nothing on the rest (a potion, a rope). */
  rowAction(item: PcItem): { id: InventoryRowAction; label: string } | null {
    if (item.status === 'dropped') return { id: 'pickUp', label: 'Pick up' };
    if (!canEquip(item)) return null;
    return { id: 'equip', label: item.equipped ? 'Unequip' : 'Equip' };
  }

  /**
   * The row's menu. A held line gets Sell (while a shop is open), Attune (when
   * it requires attunement), Give (the owner, in a campaign) and, last and
   * below the divider, Drop. A dropped line gets Discard only.
   *
   * The same array comes back while nothing about the row changes: the menu
   * takes it as an input, and a fresh array on every check would be a new
   * value each time.
   */
  rowMenu(item: PcItem, index: number): ActionMenuItem[] {
    const built = this.buildRowMenu(item);
    const key = JSON.stringify(built);
    const cached = this.rowMenus.get(index);
    if (cached?.key === key) return cached.items;
    this.rowMenus.set(index, { key, items: built });
    return built;
  }
  private readonly rowMenus = new Map<number, { key: string; items: ActionMenuItem[] }>();

  private buildRowMenu(item: PcItem): ActionMenuItem[] {
    const stack = (item.qty ?? 1) > 1;
    if (item.status === 'dropped') {
      return [{ id: 'discard', label: stack ? 'Discard one' : 'Discard', icon: MENU_ICONS.discard, danger: true }];
    }
    const menu: ActionMenuItem[] = [];
    if (this.canSell(item)) menu.push({ id: 'sell', label: 'Sell', icon: MENU_ICONS.sell });
    if (this.canAttune(item)) {
      const whyNot = this.attuneBlock(item);
      menu.push({
        id: 'attune',
        label: isAttuned(item) ? 'End attunement' : 'Attune',
        icon: MENU_ICONS.attune,
        ...(this.attuneBusy || whyNot ? { disabled: true } : {}),
        ...(whyNot ? { hint: whyNot } : {}),
      });
    }
    if (this.giveAllowed) menu.push({ id: 'give', label: stack ? 'Give all' : 'Give', icon: MENU_ICONS.give });
    menu.push({ id: 'drop', label: stack ? 'Drop all' : 'Drop', icon: MENU_ICONS.drop, danger: true });
    return menu;
  }

  /** A row's button or one of its menu items was chosen. `from` says which, so
   *  focus can go back to the same place once the row is drawn again. */
  onRowAction(index: number, action: string, from: 'action' | 'menu'): void {
    const item = this.items[index];
    if (!item) return;
    switch (action as InventoryRowAction) {
      case 'equip': this.expectRedraw(index, from); this.toggleEquipped(index); return;
      case 'pickUp': this.expectRedraw(index, from); this.pickUpItem(index); return;
      case 'drop': this.expectRedraw(index, from); this.dropItem(index); return;
      case 'discard': this.expectRedraw(index, from); this.discardItem(index); return;
      case 'attune': this.toggleAttunement(item); return;
      case 'give': this.openGive(item); return;
      case 'sell':
        this.sell(index);
        // The "how many" form takes the row's buttons' place: carry focus into it.
        if (this.sellPrompt) this.focusWhenDrawn(index, '.sell-confirm input, .sell-confirm button:not(:disabled)');
        return;
    }
  }

  // An edit is saved by the host and only then comes back as a new `pc`. The
  // row is then drawn again in another group (an equipped line moves up, a
  // dropped one moves down), and the button that had focus goes with the old
  // row. Remember that button; once it has left the page, put focus on the
  // row's new controls.
  private refocus: { index: number; from: 'action' | 'menu'; el: Element | null; until: number } | null = null;

  private expectRedraw(index: number, from: 'action' | 'menu'): void {
    this.refocus = { index, from, el: this.doc.activeElement, until: Date.now() + REFOCUS_MS };
  }

  private restoreFocus(): void {
    if (!this.refocus) return;
    afterNextRender(() => {
      const want = this.refocus;
      if (!want) return;
      if (Date.now() > want.until) { this.refocus = null; return; }
      // The old button is still on the page: this `pc` was some other update
      // (or the row did not move), so there is nothing to put back yet.
      if (want.el?.isConnected) return;
      this.refocus = null;
      // Focus is somewhere else by the user's own doing: leave it there.
      const active = this.doc.activeElement;
      if (active && active !== this.doc.body && active.isConnected) return;
      const rows = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-inv-row]'));
      const row = rows.find(r => r.dataset['invRow'] === String(want.index))
        // The line is gone (its last unit was discarded): the row before it.
        ?? rows.filter(r => Number(r.dataset['invRow']) < want.index).pop();
      const menu = row?.querySelector<HTMLElement>('.action-menu-trigger');
      const target = want.from === 'action' ? row?.querySelector<HTMLElement>('.inv-action') ?? menu : menu;
      target?.focus();
    }, { injector: this.injector });
  }

  /** Focus something inside a row once the current change has been drawn. */
  private focusWhenDrawn(index: number, selector: string): void {
    afterNextRender(() => {
      this.host.nativeElement
        .querySelector<HTMLElement>(`[data-inv-row="${index}"]`)
        ?.querySelector<HTMLElement>(selector)?.focus();
    }, { injector: this.injector });
  }

  get totalWeight(): number {
    return this.items.reduce((sum, i) => sum + (i.weight ?? 0) * (i.qty ?? 0), 0);
  }

  // ── Slot-based inventory (Darker Dungeons variant) ─────────────────────────

  readonly encumberedPenalty = ENCUMBERED_PENALTY;

  get usedSlots(): number {
    // Full inventory, not `items` — supplies are hidden from the list but their
    // containers (ration boxes / waterskins, 1 bulk each) still count toward slots.
    return usedSlots(this.pc?.inventory ?? []);
  }

  get slotCapacity(): number {
    return slotCapacity(this.pc);
  }

  /** Spoken name of the capacity button: the value, then what activating it does. */
  get capacityButtonLabel(): string {
    const what = `Slot capacity ${this.slotCapacity}. Show how it is worked out`;
    return this.canAdjust ? `${what} and adjust it` : what;
  }

  get encumbered(): boolean {
    return isEncumbered(this.pc);
  }

  bulkFor(item: PcItem): number {
    return itemBulk(item);
  }

  /** A tidy display label for an item's category. */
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

  // ── Attunement ─────────────────────────────────────────────────────────────

  /** "Attuned 2/3" for the header, or null for a character holding nothing
   *  that requires attunement. Counts the whole inventory, not just the lines
   *  listed here. */
  get attunement(): { attuned: number; max: number } | null {
    return attunementCount(this.pc?.inventory);
  }

  isAttuned(item: PcItem): boolean {
    return isAttuned(item);
  }

  /** Whether the line gets the Attune / End attunement button: it requires
   *  attunement, it is still held, and the viewer may edit this inventory. */
  canAttune(item: PcItem): boolean {
    return this.editable && this.attuneAllowed && !!item.requiresAttunement && item.status !== 'dropped';
  }

  /** Why Attune is off for this line (three items are attuned already), or null. */
  attuneBlock(item: PcItem): string | null {
    return attuneBlockedReason(this.pc?.inventory, item);
  }

  toggleAttunement(item: PcItem): void {
    if (!this.canAttune(item) || this.attuneBusy || this.attuneBlock(item)) return;
    // The server addresses the line by its position in pc.inventory.
    const index = (this.pc.inventory ?? []).indexOf(item);
    if (index < 0) return;
    this.attunementRequested.emit({ index, attuned: !isAttuned(item), name: item.name });
  }

  // ── Manage owned items (emit a new PC; host persists via updatePC/updatePCAsDm) ──

  /** Flag the whole line as dropped (kept, shown, no longer "owned"). */
  dropItem(index: number): void {
    const inventory = this.items.map(i => ({ ...i }));
    const line = inventory[index];
    if (!line) return;
    line.status = 'dropped';
    // An item that leaves the character's hands is no longer attuned (the
    // server clears it too), and it is no longer worn or wielded either.
    delete line.attuned;
    delete line.equipped;
    this.emit(inventory);
  }

  /** Take a dropped line back: it is held again, unequipped and unattuned. */
  pickUpItem(index: number): void {
    const inventory = this.items.map(i => ({ ...i }));
    const line = inventory[index];
    if (!line || line.status !== 'dropped') return;
    delete line.status;
    this.emit(inventory);
  }

  /**
   * Only available once dropped: destroy ONE unit of the stack.
   * Dropping is all-or-nothing — the whole stack leaves your hands at once —
   * but discarding is per-unit, so a dropped stack can be whittled down (and
   * the remainder picked back up) instead of being annihilated by one click.
   * The line itself is removed only when the last unit goes.
   */
  discardItem(index: number): void {
    const inventory = this.items.map(i => ({ ...i }));
    if (index < 0 || index >= inventory.length) return;
    const line = inventory[index];
    const qty = line.qty ?? 1;
    if (qty > 1) line.qty = qty - 1;
    else inventory.splice(index, 1);
    this.emit(inventory);
  }

  toggleEquipped(index: number): void {
    const inventory = this.items.map(i => ({ ...i }));
    const line = inventory[index];
    if (!line) return;
    line.equipped = !line.equipped;
    this.emit(inventory);
  }

  /**
   * Whether this line can be sold right now: any shop buys anything the
   * character is holding, so the only line without a Sell button is a dropped
   * one (no longer held — it gets Discard instead). Mirrors the server's rule.
   */
  canSell(item: PcItem): boolean {
    return this.shopOpenForMe && item.status !== 'dropped';
  }

  /** True when the line carries no catalog link and no price paid (starting
   *  gear, a note the DM handed out). The shop still buys it: the server pays
   *  half the catalog price if it knows an item by that name, else nothing —
   *  which only the server can tell, so the player is warned before selling. */
  hasNoListedPrice(item: PcItem): boolean {
    return !item.catalogKey && !(item.unitCostCp != null && item.unitCostCp > 0);
  }

  /** The line waiting on a sell confirmation — a stack of 2+ asks how many,
   *  and a line with no listed price warns that it may sell for nothing. */
  sellPrompt: { item: PcItem; qty: number } | null = null;

  /** Sell clicked: a single priced item sells straight away; a stack first
   *  asks how many (defaulting to all of it), and an unpriced line asks for a
   *  yes. Starting gear is folded into pc.inventory first. */
  sell(index: number): void {
    const item = this.items[index];
    if (!item || !this.canSell(item)) return;
    if (!(this.pc.inventory ?? []).includes(item)) {
      this.foldThen('sell', item);
      return;
    }
    if ((item.qty ?? 1) > 1 || this.hasNoListedPrice(item)) {
      this.sellPrompt = { item, qty: item.qty ?? 1 };
      return;
    }
    this.emitSell(item, 1);
  }

  setSellQty(value: string): void {
    if (this.sellPrompt) this.sellPrompt = { ...this.sellPrompt, qty: Number(value) };
  }

  /** True when the typed quantity is a whole number from 1 to the stack size. */
  get sellQtyValid(): boolean {
    const prompt = this.sellPrompt;
    return !!prompt && Number.isInteger(prompt.qty) && prompt.qty >= 1 && prompt.qty <= (prompt.item.qty ?? 1);
  }

  confirmSell(): void {
    const prompt = this.sellPrompt;
    if (!prompt || !this.sellQtyValid) return;
    this.sellPrompt = null;
    this.emitSell(prompt.item, prompt.qty);
  }

  /** `index` is the row the prompt sat on: focus goes back to its menu button. */
  cancelSell(index?: number): void {
    this.sellPrompt = null;
    if (index != null) this.focusWhenDrawn(index, '.action-menu-trigger');
  }

  private emitSell(item: PcItem, qty: number): void {
    // The server sells by position in pc.inventory. A line that is no longer
    // there (the inventory changed under the prompt) has no position to send,
    // so nothing is sold.
    const index = (this.pc.inventory ?? []).indexOf(item);
    if (index < 0) return;
    this.sellRequested.emit({ index, qty });
  }

  private emit(inventory: PcItem[]): void {
    // `inventory` is the managed (non-supply) list; re-append the supply lines
    // the Supplies pane owns so an inventory edit never discards them.
    const supplies = (this.pc.inventory ?? []).filter(isSupplyItem);
    const merged = [...inventory, ...supplies];
    // The managed list already carries the legacy starting equipment as real
    // lines, so the legacy arrays are emptied in the same save — otherwise the
    // next read would list (and then persist) those items a second time.
    const updated: PC = { ...this.pc, inventory: merged, weapons: [], gear: [] };
    // Equipping/unequipping (or losing) armor recomputes AC; unrelated edits
    // leave a hand-set AC untouched. The pre-edit pc.inventory is the right
    // baseline even though it lacks the legacy lines: only equipped armor lines
    // with an armorClass formula count, and a legacy line never has one.
    this.pcChange.emit(withRecomputedAc(updated, this.pc.inventory));
  }

  // ── DM grant form ──────────────────────────────────────────────────────────
  // The shared ItemComposerComponent authors the item (catalog pick or custom
  // homebrew with the full attribute set); this panel only maps its payload
  // onto the unchanged `itemGranted: PcItem` contract via pcItemFromAuthored —
  // the same denormalization every catalog→inventory path uses. No coins are
  // deducted — it's a grant.

  grantFormOpen = false;

  openGrantForm(): void {
    this.grantFormOpen = true;
  }

  onAuthored(item: AuthoredItem): void {
    this.itemGranted.emit(pcItemFromAuthored(item));
    this.grantFormOpen = false;
  }

  /** The composer's JSON tab: a whole paste, granted as one batch. */
  onAuthoredMany(items: AuthoredItem[]): void {
    if (items.length) this.itemsGranted.emit(items.map(pcItemFromAuthored));
    this.grantFormOpen = false;
  }

  onGrantCancelled(): void {
    this.grantFormOpen = false;
  }
}
