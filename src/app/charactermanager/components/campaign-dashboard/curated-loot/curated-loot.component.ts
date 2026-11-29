import { Component, Input, OnChanges, SimpleChanges, inject } from '@angular/core';
import { Campaign } from '../../../models/campaign';
import { CuratedLoot, CuratedLootItem, CuratedLootSummary } from '../../../models/curated-loot';
import { toLootImportPayload } from '../../../models/loot';
import { formatCp } from '../../../models/shop';
import { AuthoredItem } from '../../item-composer/authored-item';
import { CuratedLootService } from '../../../services/curated-loot.service';
import { NotificationService } from '../../../services/notification.service';
import { ConfirmService } from '../../modal/confirm.service';
import { FormsModule } from '@angular/forms';
import { ItemComposerComponent } from '../../item-composer/item-composer.component';
import { JsonImportComponent, JsonImportConfirmed } from '../../json-import/json-import.component';
import { ItemRarityComponent } from '../../item-rarity/item-rarity.component';

/**
 * DM-curated loot panel on the campaign dashboard — the standalone home for
 * prepped spoils (item lines plus a coin pile), decoupled from encounters and
 * mirroring the curated-shops/encounters panels. Lines are authored through
 * the shared ItemComposerComponent (the same form the DM grant flow uses), so
 * custom items carry the full attribute set; the JSON import/export speaks the
 * extended loot contract, and the import box (the shared JsonImportComponent)
 * checks a paste line by line before it can be sent. A list is dropped into a live session's claim pool
 * from Session Mode (copy semantics — dropping never mutates the list).
 */
@Component({
    selector: 'app-curated-loot',
    templateUrl: './curated-loot.component.html',
    styleUrls: ['./curated-loot.component.scss'],
    imports: [FormsModule, ItemComposerComponent, JsonImportComponent, ItemRarityComponent]
})
export class CuratedLootComponent implements OnChanges {
  @Input() campaign!: Campaign;

  lists: CuratedLootSummary[] = [];
  selected: CuratedLoot | null = null;
  newName = '';
  notesDraft = '';
  busy = false;
  /** The list request failed — the empty state must not claim there are none. */
  loadFailed = false;

  /** The coin pile input, in gp (persisted as copper). */
  coinGpDraft: number | null = null;

  // Paste-loot import (lines as JSON, appended). The import box owns the text
  // and checks it; the server still has the final say on catalog keys.
  lootImportOpen = false;
  lootImportError: string | null = null;
  /** True briefly after "Copy JSON" (drives the "Copied" flash). */
  lootCopied = false;

  readonly formatCp = formatCp;

  private readonly notifications = inject(NotificationService);
  private readonly confirmations = inject(ConfirmService);

  constructor(private curatedLoot: CuratedLootService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['campaign']) {
      this.selected = null;
      this.loadLists();
    }
  }

  loadLists(): void {
    if (!this.campaign) { this.lists = []; return; }
    this.curatedLoot.list(this.campaign.id).subscribe({
      next: lists => { this.lists = lists; this.loadFailed = false; },
      error: err => {
        this.loadFailed = true;
        this.notifications.error('Could not load the loot lists. Try again.', err);
      },
    });
  }

  createList(): void {
    const name = this.newName.trim();
    if (!name || this.busy) return;
    this.busy = true;
    this.curatedLoot.create(this.campaign.id, name, null).subscribe({
      next: loot => {
        this.newName = '';
        this.busy = false;
        this.select(loot);
        this.loadLists();
      },
      error: err => {
        this.busy = false;
        this.notifications.error('Could not create the loot list. Try again.', err);
      },
    });
  }

  open(summary: CuratedLootSummary): void {
    this.curatedLoot.get(summary.id).subscribe({
      next: loot => this.select(loot),
      error: err => this.notifications.error('Could not open that loot list. Try again.', err),
    });
  }

  back(): void {
    this.selected = null;
    this.loadLists(); // refresh item counts / coin totals
  }

  /** Persist the notes textarea (name unchanged). */
  saveNotes(): void {
    if (!this.selected) return;
    this.curatedLoot.update(this.selected.id, this.selected.name, this.notesDraft.trim() || null).subscribe({
      next: loot => this.select(loot),
      error: err => this.notifications.error('Could not save the notes. Your text is still here — try again.', err),
    });
  }

  /** Asks first — a stocked list is prep work that is slow to rebuild. */
  deleteList(): void {
    const loot = this.selected;
    if (!loot) return;
    this.confirmations.confirm({
      title: 'Delete Loot List',
      subject: loot.name,
      message: 'will be erased along with its items and coins. This cannot be undone.',
      confirmLabel: 'Delete Loot List',
    }).subscribe(() => this.reallyDelete(loot));
  }

  private reallyDelete(loot: CuratedLoot): void {
    this.curatedLoot.delete(loot.id).subscribe({
      next: () => this.back(),
      error: err => this.notifications.error('Could not delete the loot list. Try again.', err),
    });
  }

  // ── Lines ──────────────────────────────────────────────────────────────────

  /** The shared composer authored a line — append it to the selected list. */
  onItemAuthored(item: AuthoredItem): void {
    if (!this.selected || this.busy) return;
    this.busy = true;
    this.curatedLoot.addItem(this.selected.id, item).subscribe({
      next: loot => { this.select(loot); this.busy = false; },
      error: err => {
        this.busy = false;
        this.notifications.error('Could not add the item. Try again.', err);
      },
    });
  }

  /** Persist a qty edit from the line's number input (reverts on failure). */
  changeQty(item: CuratedLootItem, qty: number): void {
    if (!this.selected || !qty || qty < 1) return;
    this.curatedLoot.updateItem(this.selected.id, item.id, Math.floor(qty), null, null).subscribe({
      next: loot => this.select(loot),
      error: err => {
        this.notifications.error(`Could not change the quantity of ${item.name}. Try again.`, err);
        this.open({ id: this.selected!.id } as CuratedLootSummary);
      },
    });
  }

  removeItem(item: CuratedLootItem): void {
    if (!this.selected) return;
    this.curatedLoot.removeItem(this.selected.id, item.id).subscribe({
      next: loot => this.select(loot),
      error: err => this.notifications.error(`Could not remove ${item.name}. Try again.`, err),
    });
  }

  saveCoins(): void {
    if (!this.selected || this.coinGpDraft == null || this.coinGpDraft < 0) return;
    const saved = this.selected;
    this.curatedLoot.setCoins(saved.id, this.coinGpDraft).subscribe({
      next: loot => this.select(loot),
      error: err => {
        // Put the field back to the pile that is actually saved (notes draft untouched).
        if (this.selected === saved) this.coinGpDraft = saved.coinCp > 0 ? saved.coinCp / 100 : null;
        this.notifications.error('Could not save the coins. Try again.', err);
      },
    });
  }

  /** Compact attribute summary for a line (custom lines carry the stats). */
  itemMeta(item: CuratedLootItem): string {
    if (!item.custom) return 'Catalog item';
    const parts: string[] = [];
    if (item.category) parts.push(item.category);
    if (item.damage) parts.push(item.damage);
    if (item.armorClass) parts.push(`AC ${item.armorClass}`);
    if (item.weight != null) parts.push(`${item.weight} lb`);
    if (item.bulk != null) parts.push(`${item.bulk} bulk`);
    if (item.unitCostCp != null) parts.push(formatCp(item.unitCostCp));
    // Notes render on their own line under the row, not squeezed in here.
    return parts.length ? parts.join(' · ') : 'Custom item';
  }

  // ── JSON import / export ───────────────────────────────────────────────────

  toggleLootImport(): void {
    this.lootImportOpen = !this.lootImportOpen;
    this.lootImportError = null;
  }

  /** The import box's paste passed its check — send it. */
  importLoot(confirmed: JsonImportConfirmed): void {
    const payload = confirmed.loot;
    if (!this.selected || this.busy || !payload) return;
    this.busy = true;
    this.lootImportError = null;
    this.curatedLoot.importLoot(this.selected.id, payload).subscribe({
      next: loot => {
        this.busy = false;
        this.lootImportOpen = false;
        this.select(loot);
      },
      error: err => {
        this.busy = false;
        // Surface the server's message (e.g. "Unknown catalog keys: vorpal-blade").
        this.lootImportError = err?.error?.message ?? err?.message ?? 'Import failed.';
      },
    });
  }

  /** Copy the list's JSON (import format) so DMs can share or author by example. */
  copyLootJson(): void {
    if (!this.selected) return;
    navigator.clipboard?.writeText(JSON.stringify(toLootImportPayload(this.selected), null, 2));
    this.lootCopied = true;
    setTimeout(() => (this.lootCopied = false), 1500);
  }

  trackById(_index: number, x: { id: number }): number {
    return x.id;
  }

  private select(loot: CuratedLoot): void {
    this.selected = loot;
    this.notesDraft = loot.notes ?? '';
    this.coinGpDraft = loot.coinCp > 0 ? loot.coinCp / 100 : null;
  }
}
