import { InventoryPanelComponent } from './inventory-panel.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PC, PcItem } from '../../../../models/pc';
import { CatalogItem } from '../../../../models/shop';

describe('InventoryPanelComponent', () => {
  let component: InventoryPanelComponent;

  const basePc = (inventory: PcItem[] = []): PC =>
    ({ id: 1, name: 'X', clazz: 'Fighter', level: 4, playerName: 'P', inventory } as PC);

  beforeEach(() => {
    component = TestBed.createComponent(InventoryPanelComponent).componentInstance;
    component.editable = true;
  });

  it('gives the full-inventory index and freezes the inventory seen when opening', () => {
    const supplies: PcItem = { name: 'Rations', category: 'gear', qty: 3, catalogKey: 'rations' };
    const sword: PcItem = { name: 'Sword', category: 'weapon', qty: 2 };
    component.pc = basePc([supplies, sword]);
    component.giveAllowed = true;
    component.openGive(component.items[0]);
    expect(component.giveSelection!.index).toBe(1);
    sword.qty = 5;
    expect(component.giveSelection!.pc.inventory![1].qty).toBe(2);
  });

  it('does not open Give for dropped items or read-only inventories', () => {
    const item: PcItem = { name: 'Sword', category: 'weapon', qty: 1, status: 'dropped' };
    component.pc = basePc([item]);
    component.giveAllowed = true;
    component.openGive(item);
    expect(component.giveSelection).toBeNull();
    item.status = undefined;
    component.editable = false;
    component.openGive(item);
    expect(component.giveSelection).toBeNull();
  });

  it('reports a completed transfer without emitting a second PC save', () => {
    const save = spyOn(component.pcChange, 'emit');
    const transferred = spyOn(component.inventoryTransferred, 'emit');
    component.onTransferred({ inventory: [], ac: 12 });
    expect(save).not.toHaveBeenCalled();
    expect(transferred).toHaveBeenCalledWith({ inventory: [], ac: 12 });
    expect(component.transferMessage).toBe('Item transferred.');
  });

  it('flags a line as dropped without removing it, and without mutating the input', () => {
    component.pc = basePc([{ name: 'Torch', category: 'gear', qty: 2 }]);
    const spy = spyOn(component.pcChange, 'emit');

    component.dropItem(0);

    const emitted = spy.calls.mostRecent().args[0] as PC;
    expect(emitted.inventory!.length).toBe(1);
    expect(emitted.inventory![0].status).toBe('dropped');
    expect(component.pc.inventory![0].status).toBeUndefined(); // original untouched
  });

  it('discards ONE unit of a dropped stack, keeping the rest of the line', () => {
    component.pc = basePc([{ name: 'Arrows', category: 'gear', qty: 20, status: 'dropped' }]);
    const spy = spyOn(component.pcChange, 'emit');

    component.discardItem(0);

    const emitted = spy.calls.mostRecent().args[0] as PC;
    expect(emitted.inventory!.length).toBe(1);
    expect(emitted.inventory![0].qty).toBe(19);
    expect(emitted.inventory![0].status).toBe('dropped');
    expect(component.pc.inventory![0].qty).toBe(20); // original untouched
  });

  it('removes the line once the last unit is discarded', () => {
    component.pc = basePc([{ name: 'Torch', category: 'gear', qty: 1, status: 'dropped' }]);
    const spy = spyOn(component.pcChange, 'emit');

    component.discardItem(0);

    expect((spy.calls.mostRecent().args[0] as PC).inventory!.length).toBe(0);
  });

  it('treats a qty-less legacy line as a single unit and removes it', () => {
    component.pc = basePc([{ name: 'Relic', category: 'treasure', status: 'dropped' } as PcItem]);
    const spy = spyOn(component.pcChange, 'emit');

    component.discardItem(0);

    expect((spy.calls.mostRecent().args[0] as PC).inventory!.length).toBe(0);
  });

  it('toggles the equipped display flag', () => {
    component.pc = basePc([{ name: 'Shield', category: 'armor', qty: 1 }]);
    const spy = spyOn(component.pcChange, 'emit');

    component.toggleEquipped(0);

    expect((spy.calls.mostRecent().args[0] as PC).inventory![0].equipped).toBe(true);
  });

  it('recomputes AC when armor with a catalog formula is equipped', () => {
    // DEX defaults to 10 (+0), so leather (11 + Dex) resolves to AC 11.
    component.pc = basePc([{ name: 'Leather Armor', category: 'armor', qty: 1, armorClass: '11 + Dex modifier' }]);
    component.pc.ac = 10;
    const spy = spyOn(component.pcChange, 'emit');

    component.toggleEquipped(0);

    const emitted = spy.calls.mostRecent().args[0] as PC;
    expect(emitted.inventory![0].equipped).toBe(true);
    expect(emitted.ac).toBe(11);
  });

  // --- Legacy starting equipment (pc.weapons / pc.gear) folded into the list ---

  describe('legacy starting equipment', () => {
    const potion: PcItem = { name: 'Potion', category: 'gear', qty: 2 };
    const rations: PcItem = { catalogKey: 'rations', name: 'Rations (1 day)', category: 'gear', qty: 5 };

    const legacyPc = (inventory: PcItem[] = [potion]): PC => ({
      ...basePc(inventory),
      weapons: [{ name: 'Mace', dmg: '1d6+2', magic: true }],
      gear: [{ name: 'Chain Mail', equipped: true }, { name: 'Rope' }],
    });

    it('lists the legacy lines after the inventory lines, leaving inventory positions unchanged', () => {
      component.pc = legacyPc();

      expect(component.items.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope']);
      expect(component.items[0]).toBe(potion); // real lines keep their identity and index
      expect(component.items[1]).toEqual({ name: 'Mace', category: 'weapon', qty: 1, damage: '1d6+2', notes: 'magic' });
      expect(component.items[2]).toEqual({ name: 'Chain Mail', category: 'gear', qty: 1, equipped: true });
    });

    it('still hides supply lines, with the legacy lines after the remaining inventory', () => {
      component.pc = legacyPc([rations, potion]);
      expect(component.items.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope']);
    });

    it('returns the same list and line objects on every read for the same pc', () => {
      component.pc = legacyPc();

      const first = component.items;
      const second = component.items;

      expect(second).toBe(first);
      expect(second[1]).toBe(first[1]); // the built legacy line is not rebuilt
    });

    it('keeps the legacy line objects when the host passes a new PC around the same arrays', () => {
      const pc = legacyPc();
      component.pc = pc;
      const mace = component.items[1];

      component.pc = { ...pc, hp: { cur: 3, max: 10, temp: 0 } }; // unrelated change, same arrays

      expect(component.items[1]).toBe(mace);
    });

    it('rebuilds the list when the pc carries different arrays', () => {
      component.pc = legacyPc();
      const first = component.items;

      component.pc = { ...legacyPc(), weapons: [] };

      expect(component.items).not.toBe(first);
      expect(component.items.map(i => i.name)).toEqual(['Potion', 'Chain Mail', 'Rope']);
    });

    it('offers starting gear for sale, flagged as having no listed price', () => {
      component.pc = legacyPc();
      component.shopOpenForMe = true;

      expect(component.canSell(component.items[1])).toBe(true);
      expect(component.hasNoListedPrice(component.items[1])).toBe(true);
    });

    it('folds starting gear into the inventory, then asks before selling it', () => {
      component.pc = legacyPc();
      component.shopOpenForMe = true;
      const saved: PC[] = [];
      component.pcChange.subscribe(pc => saved.push(pc));
      const sold = spyOn(component.sellRequested, 'emit');
      const name = component.items[1].name;

      component.sell(1); // a starting-gear line — not in pc.inventory yet
      expect(saved.length).toBe(1);
      expect(saved[0].weapons).toEqual([]);
      expect(saved[0].gear).toEqual([]);
      expect(sold).not.toHaveBeenCalled();

      component.pc = saved[0]; // the saved character comes back
      expect(component.sellPrompt?.item.name).toBe(name);
      component.confirmSell();
      expect(sold).toHaveBeenCalledWith({ index: 1, qty: 1 });
    });

    it('dropping a legacy line persists it as a dropped inventory line and empties the legacy arrays', () => {
      component.pc = legacyPc();
      const spy = spyOn(component.pcChange, 'emit');

      component.dropItem(1); // the Mace

      const emitted = spy.calls.mostRecent().args[0] as PC;
      expect(emitted.weapons).toEqual([]);
      expect(emitted.gear).toEqual([]);
      expect(emitted.inventory!.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope']);
      expect(emitted.inventory![1].status).toBe('dropped');
      expect(emitted.inventory![2].status).toBeUndefined(); // the other legacy lines ride along untouched
      // the input PC is untouched
      expect(component.pc.weapons!.length).toBe(1);
      expect(component.pc.gear!.length).toBe(2);
      expect(component.pc.inventory!.length).toBe(1);
    });

    it('discarding a dropped legacy line removes it for good, without duplicating the rest', () => {
      component.pc = legacyPc();
      const spy = spyOn(component.pcChange, 'emit');

      component.dropItem(3); // the Rope
      // The host saves and hands the consolidated PC back.
      component.pc = spy.calls.mostRecent().args[0] as PC;
      expect(component.items.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope']);

      component.discardItem(3);

      const emitted = spy.calls.mostRecent().args[0] as PC;
      expect(emitted.inventory!.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail']);
      expect(emitted.weapons).toEqual([]);
      expect(emitted.gear).toEqual([]);
    });

    it('toggling equipped on a legacy line persists the flag on the folded line', () => {
      component.pc = legacyPc();
      const spy = spyOn(component.pcChange, 'emit');

      component.toggleEquipped(1); // equip the Mace
      let emitted = spy.calls.mostRecent().args[0] as PC;
      expect(emitted.inventory![1]).toEqual(
        { name: 'Mace', category: 'weapon', qty: 1, damage: '1d6+2', notes: 'magic', equipped: true });
      expect(emitted.weapons).toEqual([]);
      expect(emitted.gear).toEqual([]);

      component.toggleEquipped(2); // unequip the Chain Mail (legacy gear flagged equipped)
      emitted = spy.calls.mostRecent().args[0] as PC;
      expect(emitted.inventory![2].equipped).toBe(false);
    });

    it('editing a real inventory line folds the legacy lines in too', () => {
      component.pc = legacyPc();
      const spy = spyOn(component.pcChange, 'emit');

      component.dropItem(0); // the Potion

      const emitted = spy.calls.mostRecent().args[0] as PC;
      expect(emitted.inventory!.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope']);
      expect(emitted.inventory![0].status).toBe('dropped');
      expect(emitted.weapons).toEqual([]);
      expect(emitted.gear).toEqual([]);
    });

    it('keeps the supply lines when a legacy line is edited', () => {
      component.pc = legacyPc([rations, potion]);
      const spy = spyOn(component.pcChange, 'emit');

      component.toggleEquipped(1); // the Mace

      const emitted = spy.calls.mostRecent().args[0] as PC;
      // managed lines first, the Supplies pane's lines re-appended after them
      expect(emitted.inventory!.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope', 'Rations (1 day)']);
      expect(emitted.inventory![4]).toEqual(rations);
    });

    it('does not touch AC when the fold-in happens — legacy lines carry no armor formula', () => {
      component.pc = { ...legacyPc(), ac: 18 }; // hand-set AC for the legacy Chain Mail
      const spy = spyOn(component.pcChange, 'emit');

      component.toggleEquipped(2); // unequip the legacy Chain Mail
      expect((spy.calls.mostRecent().args[0] as PC).ac).toBe(18);

      component.dropItem(1);
      expect((spy.calls.mostRecent().args[0] as PC).ac).toBe(18);
    });

    it('counts no weight for legacy lines', () => {
      component.pc = legacyPc([{ name: 'Sword', category: 'weapon', qty: 1, weight: 3 }]);
      expect(component.totalWeight).toBe(3);
    });

    describe('giving a legacy line', () => {
      let spy: jasmine.Spy;

      beforeEach(() => {
        component.giveAllowed = true;
        spy = spyOn(component.pcChange, 'emit');
      });

      it('folds the starting gear in first, then opens Give once the saved character comes back', () => {
        component.pc = legacyPc([rations, potion]);

        component.openGive(component.items[1]); // Mace — not in pc.inventory yet

        // No dialog yet: the transfer endpoint needs the line saved first.
        expect(component.giveSelection).toBeNull();
        const saved = spy.calls.mostRecent().args[0] as PC;
        expect(saved.inventory!.map(i => i.name)).toEqual(['Potion', 'Mace', 'Chain Mail', 'Rope', 'Rations (1 day)']);
        expect(saved.weapons).toEqual([]);
        expect(saved.gear).toEqual([]);

        component.pc = saved; // the host hands back the persisted character

        expect(component.giveSelection!.index).toBe(1);
        expect(component.giveSelection!.pc.inventory![1].name).toBe('Mace');
        expect(spy).toHaveBeenCalledTimes(1); // resuming does not save again
      });

      it('keeps waiting through an unrelated update that arrives before the save', () => {
        const pc = legacyPc();
        component.pc = pc;
        component.openGive(component.items[1]);
        const saved = spy.calls.mostRecent().args[0] as PC;

        component.pc = { ...pc, hp: { cur: 3, max: 10, temp: 0 } }; // a poll: still unfolded
        expect(component.giveSelection).toBeNull();

        component.pc = saved;
        expect(component.giveSelection!.index).toBe(1);
      });

      it('gives up when the save never lands, so the dialog cannot open much later', () => {
        jasmine.clock().install();
        try {
          jasmine.clock().mockDate(new Date(2026, 0, 1));
          component.pc = legacyPc();
          component.openGive(component.items[1]);
          const saved = spy.calls.mostRecent().args[0] as PC;

          jasmine.clock().tick(11_000);
          component.pc = saved;

          expect(component.giveSelection).toBeNull();
        } finally {
          jasmine.clock().uninstall();
        }
      });

      it('opens Give directly for a line that is already in the inventory', () => {
        component.pc = legacyPc();
        component.openGive(component.items[0]); // Potion — a real inventory line
        expect(component.giveSelection!.index).toBe(0);
        expect(spy).not.toHaveBeenCalled();
      });
    });
  });

  describe('slot-based inventory (Darker Dungeons variant)', () => {
    const withStats = (inventory: PcItem[]): PC =>
      ({ ...basePc(inventory), race: 'Human', stats: { STR: 14, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 } } as PC);

    it('totals used slots from stamped bulk × qty, excluding dropped lines', () => {
      component.pc = withStats([
        { name: 'Longsword', category: 'weapon', qty: 2, bulk: 3 },
        { name: 'Anvil', category: 'gear', qty: 1, bulk: 9, status: 'dropped' },
      ]);
      expect(component.usedSlots).toBe(6);
    });

    it('computes capacity from species and STR (Medium 18 + mod)', () => {
      component.pc = withStats([]);
      expect(component.slotCapacity).toBe(20); // STR 14 → +2
    });

    it('flags encumbered only when over capacity', () => {
      component.pc = withStats([{ name: 'Crate', category: 'gear', qty: 1, bulk: 21 }]);
      expect(component.encumbered).toBe(true);

      component.pc = withStats([{ name: 'Crate', category: 'gear', qty: 1, bulk: 20 }]);
      expect(component.encumbered).toBe(false); // at capacity is fine
    });

    it('falls back to weight-band bulk for unstamped lines', () => {
      expect(component.bulkFor({ name: 'Rope', category: 'gear', qty: 1, weight: 5 })).toBe(2);
      expect(component.bulkFor({ name: 'Note', category: 'gear', qty: 1 })).toBe(1);
    });

    it('counts the DM lines on the capacity, encumbrance included', () => {
      component.pc = { ...withStats([{ name: 'Crate', category: 'gear', qty: 1, bulk: 22 }]),
        statAdjustments: { capacity: [{ value: 3, label: 'Bag of Holding' }] } };
      expect(component.slotCapacity).toBe(23);
      expect(component.encumbered).toBe(false);
    });

    it('makes the capacity a button that asks for its breakdown, except for a follower', () => {
      const fixture = TestBed.createComponent(InventoryPanelComponent);
      Object.assign(fixture.componentInstance, { pc: withStats([]), slotInventory: true, breakdownEnabled: true, canAdjust: true });
      fixture.detectChanges();
      let requested: string | undefined;
      fixture.componentInstance.breakdownRequested.subscribe(stat => (requested = stat));
      const button: HTMLButtonElement = fixture.nativeElement.querySelector('.inv-slots .breakdown-btn');
      expect(button.textContent?.trim()).toBe('20');
      expect(button.getAttribute('aria-label')).toBe('Slot capacity 20. Show how it is worked out and adjust it');
      button.click();
      expect(requested).toBe('capacity');

      const follower = TestBed.createComponent(InventoryPanelComponent);
      Object.assign(follower.componentInstance, { pc: withStats([]), slotInventory: true, breakdownEnabled: false });
      follower.detectChanges();
      expect(follower.nativeElement.querySelector('.inv-slots .breakdown-btn')).toBeNull();
      expect(follower.nativeElement.querySelector('.inv-slots').textContent).toContain('Slots 0 / 20');
    });
  });

  it('sums total weight across quantities', () => {
    component.pc = basePc([
      { name: 'Rations', category: 'gear', qty: 3, weight: 2 },
      { name: 'Sword', category: 'weapon', qty: 1, weight: 3 },
    ]);
    expect(component.totalWeight).toBe(9);
  });

  describe('canSell', () => {
    const catalogItem: PcItem = { name: 'Longsword', category: 'weapon', qty: 1, catalogKey: 'longsword' };
    const adHocItem: PcItem = { name: 'Heirloom Ring', category: 'gear', qty: 1, unitCostCp: 500 };
    const priceless: PcItem = { name: 'Note', category: 'gear', qty: 1 };

    it('is false when no shop is open', () => {
      component.shopOpenForMe = false;
      expect(component.canSell(catalogItem)).toBe(false);
    });

    it('is true for every held line while a shop is open, priced or not', () => {
      component.shopOpenForMe = true;
      for (const item of [catalogItem, adHocItem, priceless]) {
        expect(component.canSell(item)).withContext(item.name).toBe(true);
      }
    });

    it('is false for a dropped item', () => {
      component.shopOpenForMe = true;
      expect(component.canSell({ ...catalogItem, status: 'dropped' })).toBe(false);
    });

    it('flags only a line with neither a catalog key nor a price paid', () => {
      expect(component.hasNoListedPrice(catalogItem)).toBe(false);
      expect(component.hasNoListedPrice(adHocItem)).toBe(false);
      expect(component.hasNoListedPrice(priceless)).toBe(true);
    });
  });

  describe('sell', () => {
    const supply: PcItem = { name: 'Rations', category: 'gear', qty: 4, catalogKey: 'rations' };
    const sword: PcItem = { name: 'Longsword', category: 'weapon', qty: 1, catalogKey: 'longsword' };
    const arrows: PcItem = { name: 'Arrows', category: 'weapon', qty: 20, catalogKey: 'arrows' };
    let spy: jasmine.Spy;

    beforeEach(() => {
      component.pc = { ...component.pc, inventory: [supply, sword, arrows], weapons: [], gear: [] };
      component.shopOpenForMe = true;
      spy = spyOn(component.sellRequested, 'emit');
    });

    it('sells a single item straight away, by its position in pc.inventory', () => {
      // The hidden supply line sits first, so the sword is row 0 here but
      // index 1 in pc.inventory — the server needs the latter.
      expect(component.items[0]).toBe(sword);
      component.sell(0);
      expect(spy).toHaveBeenCalledWith({ index: 1, qty: 1 });
      expect(component.sellPrompt).toBeNull();
    });

    it('asks how many before selling from a stack, defaulting to all of it', () => {
      component.sell(1);
      expect(spy).not.toHaveBeenCalled();
      expect(component.sellPrompt).toEqual({ item: arrows, qty: 20 });

      component.setSellQty('5');
      component.confirmSell();
      expect(spy).toHaveBeenCalledWith({ index: 2, qty: 5 });
      expect(component.sellPrompt).toBeNull();
    });

    it('refuses a quantity outside the stack', () => {
      component.sell(1);
      for (const bad of ['0', '21', '2.5', '']) {
        component.setSellQty(bad);
        expect(component.sellQtyValid).withContext(bad).toBeFalse();
        component.confirmSell();
      }
      expect(spy).not.toHaveBeenCalled();
    });

    it('asks for a yes before selling a single item with no listed price', () => {
      const note: PcItem = { name: 'Note', category: 'gear', qty: 1 };
      component.pc = { ...component.pc, inventory: [note] };
      component.sell(0);
      expect(spy).not.toHaveBeenCalled();
      expect(component.sellPrompt).toEqual({ item: note, qty: 1 });

      component.confirmSell();
      expect(spy).toHaveBeenCalledWith({ index: 0, qty: 1 });
    });

    it('cancel closes the prompt without selling', () => {
      component.sell(1);
      component.cancelSell();
      expect(component.sellPrompt).toBeNull();
      expect(spy).not.toHaveBeenCalled();
    });

    it('does nothing when the shop will not buy the line', () => {
      component.shopOpenForMe = false;
      component.sell(0);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  // --- DM grants (the shared composer authors; this panel maps → PcItem) ---

  describe('grant via the shared composer', () => {
    const catalogLongsword: CatalogItem = {
      itemKey: 'longsword', name: 'Longsword', category: 'WEAPON', costCp: 1500,
      weight: 3, bulk: 2, details: { damage: '1d8 slashing', properties: ['versatile (1d10)'] },
    };

    beforeEach(() => {
      component.pc = basePc([]);
      component.grantFormOpen = true;
    });

    it('emits a denormalized catalog PcItem — details flattened, base fields win', () => {
      const emitted: PcItem[] = [];
      component.itemGranted.subscribe(i => emitted.push(i));

      component.onAuthored({ kind: 'catalog', item: catalogLongsword, qty: 2 });

      expect(emitted.length).toBe(1);
      expect(emitted[0]).toEqual({
        catalogKey: 'longsword',
        name: 'Longsword',
        category: 'weapon',
        qty: 2,
        unitCostCp: 1500,
        weight: 3,
        bulk: 2,
        damage: '1d8 slashing',
        properties: ['versatile (1d10)'],
      });
      expect(component.grantFormOpen).toBeFalse(); // form closes after the grant
    });

    it('emits a fully stat’d custom PcItem — value → unitCostCp, weight-band bulk, damage, notes', () => {
      const emitted: PcItem[] = [];
      component.itemGranted.subscribe(i => emitted.push(i));

      component.onAuthored({
        kind: 'custom', name: 'Flametongue', category: 'weapon', qty: 1,
        valueGp: 50, weight: 3, damage: '1d8 slashing + 2d6 fire', notes: 'Ignites.',
      });

      expect(emitted[0]).toEqual({
        name: 'Flametongue', category: 'weapon', qty: 1,
        unitCostCp: 5000, weight: 3, bulk: 2, // 3 lb → the ≤5 lb band, same as a conversion
        damage: '1d8 slashing + 2d6 fire', notes: 'Ignites.',
      });
    });

    it('emits a bare custom PcItem with the unknown-weight bulk default', () => {
      const emitted: PcItem[] = [];
      component.itemGranted.subscribe(i => emitted.push(i));

      component.onAuthored({ kind: 'custom', name: 'Cracked Dragon Fang', category: 'gear', qty: 1 });

      expect(emitted[0]).toEqual({ name: 'Cracked Dragon Fang', category: 'gear', qty: 1, bulk: 1 });
    });

    it('emits a JSON paste as one batch of denormalized PcItems and closes the form', () => {
      const batches: PcItem[][] = [];
      const singles: PcItem[] = [];
      component.itemsGranted.subscribe(b => batches.push(b));
      component.itemGranted.subscribe(i => singles.push(i));
      component.grantFormOpen = true;

      component.onAuthoredMany([
        { kind: 'catalog', item: catalogLongsword, qty: 2 },
        { kind: 'custom', name: 'Cracked Dragon Fang', category: 'gear', qty: 1 },
      ]);

      expect(batches.length).toBe(1);
      expect(batches[0].map(i => i.name)).toEqual(['Longsword', 'Cracked Dragon Fang']);
      expect(batches[0][0].catalogKey).toBe('longsword');
      expect(batches[0][1]).toEqual({ name: 'Cracked Dragon Fang', category: 'gear', qty: 1, bulk: 1 });
      expect(singles.length).toBe(0); // never one save per item
      expect(component.grantFormOpen).toBeFalse();
    });

    it('cancel closes the form without emitting', () => {
      const emitted: PcItem[] = [];
      component.itemGranted.subscribe(i => emitted.push(i));

      component.onGrantCancelled();

      expect(component.grantFormOpen).toBeFalse();
      expect(emitted.length).toBe(0);
    });
  });
});

describe('InventoryPanelComponent: magic items', () => {
  const sword: PcItem = { name: 'Longsword', category: 'weapon', qty: 1, weight: 3, bulk: 2, damage: '1d8 slashing' };
  const staff: PcItem = {
    name: 'Staff of Skulls (Rare)', category: 'weapon', qty: 1, weight: 4, bulk: 2, damage: '1d6 bludgeoning',
    notes: 'The staff has 7 charges.', rarity: 'RARE', requiresAttunement: true,
    attunementNote: 'by a Sorcerer, Warlock, or Wizard',
  };
  const cloak: PcItem = { name: 'Cloak of Many Fashions', category: 'gear', qty: 1, bulk: 1, rarity: 'COMMON' };

  function render(inventory: PcItem[], slotInventory: boolean): HTMLElement {
    const fixture = TestBed.createComponent(InventoryPanelComponent);
    Object.assign(fixture.componentInstance, {
      pc: { id: 1, name: 'X', clazz: 'Wizard', level: 4, playerName: 'P', inventory } as PC,
      slotInventory,
    });
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const row = (el: HTMLElement, name: string) =>
    Array.from(el.querySelectorAll<HTMLElement>('.inv-item')).find(r => r.textContent!.includes(name))!;

  for (const slotInventory of [false, true]) {
    const mode = slotInventory ? 'slot view' : 'weight view';

    it(`shows a magic item's rarity and attunement beside its name (${mode})`, () => {
      const el = render([sword, staff, cloak], slotInventory);
      const staffRow = row(el, 'Staff of Skulls');
      expect(staffRow.querySelector('.equip-item-name .rarity-tag')!.textContent!.trim()).toBe('Rare');
      expect(staffRow.querySelector('.equip-item-name .attunement-note')!.textContent!.trim())
        .toBe('Requires attunement by a Sorcerer, Warlock, or Wizard');
      expect(staffRow.querySelector('.inv-item-notes')!.textContent).toContain('7 charges');
      const cloakRow = row(el, 'Cloak of Many Fashions');
      expect(cloakRow.querySelector('.rarity-tag')!.textContent!.trim()).toBe('Common');
      expect(cloakRow.querySelector('.attunement-note')).toBeNull();
    });

    it(`shows nothing new on a mundane line (${mode})`, () => {
      const el = render([sword, staff], slotInventory);
      const swordRow = row(el, 'Longsword');
      expect(swordRow.querySelector('.rarity-tag')).toBeNull();
      expect(swordRow.querySelector('.attunement-note')).toBeNull();
      expect(swordRow.querySelector('app-item-rarity')!.children.length).toBe(0);
      expect(swordRow.querySelector('.equip-item-meta')!.textContent!.replace(/\s+/g, ' ').trim())
        .toBe(slotInventory ? 'Weapon · 1d8 slashing · 2 bulk' : 'Weapon · 1d8 slashing · 3 lb');
    });
  }
});

describe('InventoryPanelComponent: attunement', () => {
  const magic = (name: string, over: Partial<PcItem> = {}): PcItem =>
    ({ name, category: 'gear', qty: 1, bulk: 1, rarity: 'RARE', requiresAttunement: true, ...over });
  const rope: PcItem = { name: 'Rope', category: 'gear', qty: 1, weight: 10, bulk: 3 };
  const rations: PcItem = { name: 'Rations', category: 'gear', qty: 3, catalogKey: 'rations' };
  const pcWith = (inventory: PcItem[]): PC =>
    ({ id: 1, name: 'X', clazz: 'Wizard', level: 4, playerName: 'P', inventory } as PC);

  describe('the panel', () => {
    let component: InventoryPanelComponent;
    let requested: jasmine.Spy;

    beforeEach(() => {
      component = TestBed.createComponent(InventoryPanelComponent).componentInstance;
      component.editable = true;
      requested = spyOn(component.attunementRequested, 'emit');
    });

    it('offers the control on a held line that requires attunement, to whoever may edit', () => {
      const staff = magic('Staff');
      component.pc = pcWith([rope, staff, magic('Cloak', { status: 'dropped' })]);
      expect(component.canAttune(staff)).toBeTrue();
      expect(component.canAttune(rope)).toBeFalse();
      expect(component.canAttune(component.pc.inventory![2])).toBeFalse(); // dropped lines get no control

      component.editable = false; // a read-only viewer
      expect(component.canAttune(staff)).toBeFalse();
      component.editable = true;
      component.attuneAllowed = false; // a follower's sheet
      expect(component.canAttune(staff)).toBeFalse();
    });

    it('asks the host to attune, by the position in pc.inventory and the line name', () => {
      // The hidden supply line sits first, so the staff is row 1 here but index 2 on the server.
      const staff = magic('Staff of Skulls (Rare)');
      component.pc = pcWith([rations, rope, staff]);
      expect(component.items.indexOf(staff)).toBe(1);

      component.toggleAttunement(staff);

      expect(requested).toHaveBeenCalledOnceWith({ index: 2, attuned: true, name: 'Staff of Skulls (Rare)' });
    });

    it('asks to end an attunement on an attuned line', () => {
      const staff = magic('Staff', { attuned: true });
      component.pc = pcWith([staff]);
      component.toggleAttunement(staff);
      expect(requested).toHaveBeenCalledOnceWith({ index: 0, attuned: false, name: 'Staff' });
    });

    it('never changes the inventory itself: the attunement endpoint does', () => {
      const save = spyOn(component.pcChange, 'emit');
      const staff = magic('Staff');
      component.pc = pcWith([staff]);
      component.toggleAttunement(staff);
      expect(save).not.toHaveBeenCalled();
      expect(staff.attuned).toBeUndefined();
    });

    it('blocks a fourth attunement with the reason, and still lets one end', () => {
      const amulet = magic('Amulet');
      const ring = magic('Ring', { attuned: true });
      component.pc = pcWith([ring, magic('Cloak', { attuned: true }), magic('Staff', { attuned: true }), amulet]);
      expect(component.attuneBlock(amulet)).toBe('Already attuned to 3 items. End an attunement first.');
      expect(component.attuneBlock(ring)).toBeNull();

      component.toggleAttunement(amulet);
      expect(requested).not.toHaveBeenCalled();
      component.toggleAttunement(ring);
      expect(requested).toHaveBeenCalledOnceWith({ index: 0, attuned: false, name: 'Ring' });
    });

    it('does nothing while a change is on its way, for a viewer who may not, or for a line that is gone', () => {
      const staff = magic('Staff');
      component.pc = pcWith([staff]);
      component.attuneBusy = true;
      component.toggleAttunement(staff);
      component.attuneBusy = false;
      component.editable = false;
      component.toggleAttunement(staff);
      component.editable = true;
      component.toggleAttunement(magic('Staff')); // not the line in pc.inventory
      component.toggleAttunement(rope);
      expect(requested).not.toHaveBeenCalled();
    });

    it('counts the attuned lines for the header, and has no count without something to attune to', () => {
      component.pc = pcWith([rope]);
      expect(component.attunement).toBeNull();
      component.pc = pcWith([rope, magic('Staff'), magic('Ring', { attuned: true }),
        magic('Cloak', { attuned: true, status: 'dropped' })]);
      expect(component.attunement).toEqual({ attuned: 1, max: 3 });
    });

    it('ends the attunement of a line that is dropped, like the server', () => {
      const save = spyOn(component.pcChange, 'emit');
      component.pc = pcWith([magic('Staff', { attuned: true }), magic('Ring', { attuned: true })]);

      component.dropItem(0);

      const emitted = save.calls.mostRecent().args[0] as PC;
      expect(emitted.inventory![0].status).toBe('dropped');
      expect('attuned' in emitted.inventory![0]).toBeFalse();
      expect(emitted.inventory![1].attuned).toBeTrue(); // the other line keeps its attunement
      expect(component.pc.inventory![0].attuned).toBeTrue(); // input untouched
    });

    it('keeps the attunement of a line that is only equipped or unequipped', () => {
      const save = spyOn(component.pcChange, 'emit');
      component.pc = pcWith([magic('Staff', { attuned: true })]);
      component.toggleEquipped(0);
      expect((save.calls.mostRecent().args[0] as PC).inventory![0])
        .toEqual(jasmine.objectContaining({ attuned: true, equipped: true }));
    });
  });

  describe('as rendered', () => {
    function render(inventory: PcItem[], inputs: Partial<InventoryPanelComponent> = {}) {
      const fixture = TestBed.createComponent(InventoryPanelComponent);
      Object.assign(fixture.componentInstance, { pc: pcWith(inventory), editable: true, ...inputs });
      fixture.detectChanges();
      return fixture;
    }
    const row = (el: HTMLElement, name: string) =>
      Array.from(el.querySelectorAll<HTMLElement>('.inv-item')).find(r => r.textContent!.includes(name))!;
    const words = (node: Element | null) => node?.textContent?.replace(/\s+/g, ' ').trim();
    /** Open the row's menu and hand back its Attune / End attunement item, if it has one. */
    const attuneItem = (fixture: ComponentFixture<InventoryPanelComponent>, name: string) => {
      const line = row(fixture.nativeElement, name);
      line.querySelector<HTMLButtonElement>('.action-menu-trigger')?.click();
      fixture.detectChanges();
      const item = Array.from(line.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
        .find(i => /attun/i.test(i.textContent ?? '')) ?? null;
      return item;
    };
    const label = (item: Element | null) => words(item?.querySelector('.action-menu-label') ?? null);
    const off = (item: Element | null) => item?.getAttribute('aria-disabled') === 'true';

    for (const slotInventory of [false, true]) {
      const mode = slotInventory ? 'slot view' : 'weight view';

      it(`gives a line that requires attunement an Attune item in its menu (${mode})`, () => {
        const fixture = render([rope, magic('Staff of Skulls (Rare)')], { slotInventory });
        const el: HTMLElement = fixture.nativeElement;
        expect(attuneItem(fixture, 'Rope')).toBeNull(); // a mundane line gets nothing new
        expect(row(el, 'Rope').querySelector('.inv-attuned-tag')).toBeNull();

        const item = attuneItem(fixture, 'Staff of Skulls')!;
        expect(item.tagName).toBe('BUTTON');
        expect(label(item)).toBe('Attune');
        expect(off(item)).toBeFalse();
        expect(item.hasAttribute('aria-describedby')).toBeFalse();

        let asked: unknown;
        fixture.componentInstance.attunementRequested.subscribe(r => (asked = r));
        item.click();
        expect(asked).toEqual({ index: 1, attuned: true, name: 'Staff of Skulls (Rare)' });
      });

      it(`shows an attuned line with its tag and an End attunement item (${mode})`, () => {
        const fixture = render([magic('Ring', { attuned: true })], { slotInventory });
        expect(words(row(fixture.nativeElement, 'Ring').querySelector('.inv-attuned-tag'))).toBe('attuned');
        expect(label(attuneItem(fixture, 'Ring'))).toBe('End attunement');
      });

      it(`shows Attuned n/3 in the header only when there is something to attune to (${mode})`, () => {
        const none: HTMLElement = render([rope], { slotInventory }).nativeElement;
        expect(none.querySelector('.inv-attuned-count')).toBeNull();
        expect(none.querySelector('.panel-header')!.textContent).not.toContain('Attuned');

        const some: HTMLElement = render(
          [rope, magic('Staff'), magic('Ring', { attuned: true }), magic('Cloak', { attuned: true, status: 'dropped' })],
          { slotInventory }).nativeElement;
        const count = some.querySelector('.panel-header .inv-attuned-count')!;
        expect(words(count.querySelector('[aria-hidden="true"]'))).toBe('Attuned 1/3');
        expect(words(count.querySelector('.visually-hidden'))).toBe('Attuned to 1 of 3 items');
        expect(count.classList).not.toContain('full');
      });

      it(`turns Attune off on the other lines once three are attuned, and says why (${mode})`, () => {
        const fixture = render(
          [magic('Ring', { attuned: true }), magic('Cloak', { attuned: true }), magic('Staff', { attuned: true }),
            magic('Amulet')], { slotInventory });
        const el: HTMLElement = fixture.nativeElement;
        const reason = 'Already attuned to 3 items. End an attunement first.';
        const blocked = attuneItem(fixture, 'Amulet')!;
        expect(off(blocked)).toBeTrue();
        // The reason is on screen under the label, not in a tooltip, and is the item's description.
        const described = el.querySelector('#' + blocked.getAttribute('aria-describedby'))!;
        expect(described.classList).toContain('action-menu-hint');
        expect(words(described)).toBe(reason);
        let asked = false;
        fixture.componentInstance.attunementRequested.subscribe(() => (asked = true));
        blocked.click();
        expect(asked).toBeFalse();
        // The three attuned lines can still end theirs.
        const ring = attuneItem(fixture, 'Ring')!;
        expect(off(ring)).toBeFalse();
        expect(ring.hasAttribute('aria-describedby')).toBeFalse();
        expect(words(el.querySelector('.inv-attuned-count [aria-hidden="true"]'))).toBe('Attuned 3/3');
        expect(el.querySelector('.inv-attuned-count')!.classList).toContain('full');
      });
    }

    it('gives a dropped line no Attune item and no attuned tag', () => {
      const fixture = render([magic('Staff', { status: 'dropped', attuned: true })]);
      expect(attuneItem(fixture, 'Staff')).toBeNull();
      expect(row(fixture.nativeElement, 'Staff').querySelector('.inv-attuned-tag')).toBeNull();
    });

    it('gives a read-only viewer and a follower the tag but no control', () => {
      const readOnly = render([magic('Ring', { attuned: true })], { editable: false });
      expect(readOnly.nativeElement.querySelector('.action-menu-trigger')).toBeNull();
      expect(attuneItem(readOnly, 'Ring')).toBeNull();
      expect(words(row(readOnly.nativeElement, 'Ring').querySelector('.inv-attuned-tag'))).toBe('attuned');
      expect(readOnly.nativeElement.querySelector('.inv-attuned-count')).not.toBeNull();

      const follower = render([magic('Ring')], { attuneAllowed: false });
      expect(attuneItem(follower, 'Ring')).toBeNull();
    });

    it('holds every Attune item while a change is on its way', () => {
      const fixture = render([magic('Ring'), magic('Staff', { attuned: true })], { attuneBusy: true });
      const ring = attuneItem(fixture, 'Ring')!;
      expect(off(ring)).toBeTrue();
      expect(ring.hasAttribute('aria-describedby')).toBeFalse(); // busy is not a reason to explain
      expect(off(attuneItem(fixture, 'Staff'))).toBeTrue();
    });
  });
});

describe('InventoryPanelComponent: one action per row', () => {
  const sword: PcItem = { name: 'Longsword', category: 'weapon', qty: 1, damage: '1d8 slashing' };
  const mail: PcItem = { name: 'Chain Mail', category: 'armor', qty: 1, armorClass: '16', equipped: true };
  const potion: PcItem = { name: 'Potion of Healing', category: 'gear', qty: 3, catalogKey: 'potion-of-healing' };
  const rope: PcItem = { name: 'Rope', category: 'gear', qty: 1, status: 'dropped' };
  const pcWith = (inventory: PcItem[], over: Partial<PC> = {}): PC =>
    ({ id: 1, name: 'X', clazz: 'Fighter', level: 4, playerName: 'P', inventory, ...over } as PC);

  describe('the panel', () => {
    let component: InventoryPanelComponent;

    beforeEach(() => {
      component = TestBed.createComponent(InventoryPanelComponent).componentInstance;
      component.editable = true;
    });

    it('lists what is equipped first, then what is carried, then what was dropped', () => {
      component.pc = pcWith([sword, rope, mail, potion]);
      expect(component.groups.map(g => [g.key, g.title, g.rows.map(r => r.item.name)])).toEqual([
        ['equipped', 'Equipped', ['Chain Mail']],
        ['carried', 'Carried', ['Longsword', 'Potion of Healing']],
        ['dropped', 'Dropped', ['Rope']],
      ]);
    });

    it('keeps each row at its position in the stored list, which the edits take', () => {
      const save = spyOn(component.pcChange, 'emit');
      component.pc = pcWith([sword, rope, mail, potion]);
      const mailRow = component.groups[0].rows[0];
      expect(mailRow.index).toBe(2);

      component.onRowAction(mailRow.index, 'equip', 'action');

      const saved = (save.calls.mostRecent().args[0] as PC).inventory!;
      expect(saved.map(i => i.name)).toEqual(['Longsword', 'Rope', 'Chain Mail', 'Potion of Healing']); // order untouched
      expect(saved[2].equipped).toBeFalse();
    });

    it('leaves out a group with nothing in it', () => {
      component.pc = pcWith([sword, potion]);
      expect(component.groups.map(g => g.key)).toEqual(['carried']);
      component.pc = pcWith([]);
      expect(component.groups).toEqual([]);
    });

    it('files a dropped line under Dropped even if it still carries the equipped flag', () => {
      component.pc = pcWith([{ ...mail, status: 'dropped' }]);
      expect(component.groups.map(g => g.key)).toEqual(['dropped']);
    });

    it('shows Equip or Unequip only on what can be worn or wielded', () => {
      expect(component.rowAction(sword)).toEqual({ id: 'equip', label: 'Equip' });
      expect(component.rowAction(mail)).toEqual({ id: 'equip', label: 'Unequip' });
      expect(component.rowAction(potion)).toBeNull();
      expect(component.rowAction({ name: "Thieves' Tools", category: 'gear', qty: 1 })).toBeNull();
    });

    it('shows Pick up on a dropped line', () => {
      expect(component.rowAction(rope)).toEqual({ id: 'pickUp', label: 'Pick up' });
    });

    it('puts Give and, last and destructive, Drop in the menu of a held line', () => {
      component.pc = pcWith([sword, potion]);
      component.giveAllowed = true;
      expect(component.rowMenu(sword, 0).map(i => [i.id, i.label, !!i.danger])).toEqual([
        ['give', 'Give', false], ['drop', 'Drop', true],
      ]);
      expect(component.rowMenu(potion, 1).map(i => i.label)).toEqual(['Give all', 'Drop all']);
    });

    it('offers no Give to a viewer who may not give', () => {
      component.pc = pcWith([sword]);
      expect(component.rowMenu(sword, 0).map(i => i.id)).toEqual(['drop']);
    });

    it('adds Sell first while a shop is open, and Attune on a line that requires it', () => {
      const ring: PcItem = { name: 'Ring', category: 'gear', qty: 1, requiresAttunement: true };
      component.pc = pcWith([ring]);
      component.giveAllowed = true;
      component.shopOpenForMe = true;
      expect(component.rowMenu(ring, 0).map(i => i.id)).toEqual(['sell', 'attune', 'give', 'drop']);
    });

    it('gives a dropped line Discard and nothing else', () => {
      component.pc = pcWith([rope, { ...potion, status: 'dropped' }]);
      component.giveAllowed = true;
      component.shopOpenForMe = true;
      expect(component.rowMenu(component.items[0], 0)).toEqual(
        [jasmine.objectContaining({ id: 'discard', label: 'Discard', danger: true })]);
      expect(component.rowMenu(component.items[1], 1).map(i => i.label)).toEqual(['Discard one']);
    });

    it('hands back the same menu while nothing about the row changes', () => {
      component.pc = pcWith([sword]);
      const first = component.rowMenu(sword, 0);
      expect(component.rowMenu(sword, 0)).toBe(first);
      component.giveAllowed = true;
      expect(component.rowMenu(sword, 0)).not.toBe(first);
    });

    it('picks a dropped line back up without changing anything else on it', () => {
      const save = spyOn(component.pcChange, 'emit');
      component.pc = pcWith([sword, { ...potion, status: 'dropped' }]);

      component.onRowAction(1, 'pickUp', 'action');

      const saved = (save.calls.mostRecent().args[0] as PC).inventory!;
      expect('status' in saved[1]).toBeFalse();
      expect(saved[1]).toEqual(potion);
      expect(component.pc.inventory![1].status).toBe('dropped'); // input untouched
    });

    it('does not pick up a line that was never dropped', () => {
      const save = spyOn(component.pcChange, 'emit');
      component.pc = pcWith([sword]);
      component.pickUpItem(0);
      expect(save).not.toHaveBeenCalled();
    });

    it('takes a dropped line off: it is no longer worn', () => {
      const save = spyOn(component.pcChange, 'emit');
      component.pc = pcWith([mail], { ac: 16 });

      component.onRowAction(0, 'drop', 'menu');

      const saved = save.calls.mostRecent().args[0] as PC;
      expect(saved.inventory![0].status).toBe('dropped');
      expect('equipped' in saved.inventory![0]).toBeFalse();
    });

    it('routes each choice to its action', () => {
      component.pc = pcWith([sword, { ...potion, status: 'dropped' }]);
      component.giveAllowed = true;
      component.shopOpenForMe = true;
      const save = spyOn(component.pcChange, 'emit');
      const sold = spyOn(component.sellRequested, 'emit');

      component.onRowAction(0, 'give', 'menu');
      expect(component.giveSelection!.index).toBe(0);

      component.onRowAction(1, 'discard', 'menu');
      expect((save.calls.mostRecent().args[0] as PC).inventory![1].qty).toBe(2);

      component.onRowAction(0, 'sell', 'menu'); // one unpriced sword: asks first
      expect(component.sellPrompt!.item).toBe(sword);
      expect(sold).not.toHaveBeenCalled();

      component.onRowAction(9, 'drop', 'menu'); // no such row
      expect(save).toHaveBeenCalledTimes(1);
    });
  });

  describe('as rendered', () => {
    function render(inventory: PcItem[], inputs: Partial<InventoryPanelComponent> = {}) {
      const fixture = TestBed.createComponent(InventoryPanelComponent);
      Object.assign(fixture.componentInstance, { pc: pcWith(inventory), editable: true, giveAllowed: true, ...inputs });
      document.body.appendChild(fixture.nativeElement);
      fixture.detectChanges();
      return fixture;
    }
    const row = (el: HTMLElement, name: string) =>
      Array.from(el.querySelectorAll<HTMLElement>('.inv-item')).find(r => r.textContent!.includes(name))!;
    const buttons = (el: HTMLElement, name: string) =>
      Array.from(row(el, name).querySelectorAll<HTMLButtonElement>('button')).map(b => b.getAttribute('aria-label'));
    let fixture: ComponentFixture<InventoryPanelComponent>;

    afterEach(() => {
      fixture?.destroy();
      fixture?.nativeElement.remove();
    });

    it('shows one action and a menu button on a row, and only the menu button on a potion', () => {
      fixture = render([sword, mail, potion, rope]);
      const el: HTMLElement = fixture.nativeElement;
      expect(buttons(el, 'Longsword')).toEqual(['Equip Longsword', 'More actions for Longsword']);
      expect(buttons(el, 'Chain Mail')).toEqual(['Unequip Chain Mail', 'More actions for Chain Mail']);
      expect(buttons(el, 'Potion')).toEqual(['More actions for Potion of Healing']);
      expect(buttons(el, 'Rope')).toEqual(['Pick up Rope', 'More actions for Rope']);
      // Four rows, seven buttons; before, each row carried three.
      expect(el.querySelectorAll('.inv-list button').length).toBe(7);
    });

    it('names each group for a screen reader and titles it when there is more than one', () => {
      fixture = render([sword, mail, rope]);
      const el: HTMLElement = fixture.nativeElement;
      const groups = Array.from(el.querySelectorAll<HTMLElement>('.inv-group'));
      expect(groups.map(g => [g.getAttribute('role'), g.getAttribute('aria-label')]))
        .toEqual([['group', 'Equipped'], ['group', 'Carried'], ['group', 'Dropped']]);
      expect(groups.map(g => g.querySelector('.inv-group-title')!.textContent!.trim()))
        .toEqual(['Equipped', 'Carried', 'Dropped']);
      expect(groups.map(g => g.querySelector('.equip-item-name > span')!.textContent!.trim()))
        .toEqual(['Chain Mail', 'Longsword', 'Rope']);
    });

    it('shows no title over a list that is all one group', () => {
      fixture = render([sword, potion]);
      expect(fixture.nativeElement.querySelectorAll('.inv-group').length).toBe(1);
      expect(fixture.nativeElement.querySelector('.inv-group-title')).toBeNull();
    });

    it('keeps Drop off the row: it is the last item of the menu, below a divider', () => {
      fixture = render([sword]);
      const line = row(fixture.nativeElement, 'Longsword');
      expect(line.textContent).not.toContain('Drop');

      const trigger = line.querySelector<HTMLButtonElement>('.action-menu-trigger')!;
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      trigger.click();
      fixture.detectChanges();
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      const menu = line.querySelector('[role="menu"]')!;
      expect(menu.getAttribute('aria-label')).toBe('More actions for Longsword');
      const last = menu.lastElementChild!;
      expect(last.textContent!.trim()).toBe('Drop');
      expect(last.classList).toContain('danger');
      expect(last.previousElementSibling!.getAttribute('role')).toBe('separator');
    });

    it('drops a line from the menu', () => {
      fixture = render([sword]);
      const save = spyOn(fixture.componentInstance.pcChange, 'emit');
      const line = row(fixture.nativeElement, 'Longsword');
      line.querySelector<HTMLButtonElement>('.action-menu-trigger')!.click();
      fixture.detectChanges();
      (line.querySelector('[role="menu"]')!.lastElementChild as HTMLButtonElement).click();
      expect((save.calls.mostRecent().args[0] as PC).inventory![0].status).toBe('dropped');
    });

    it('gives a read-only viewer the groups and no buttons', () => {
      fixture = render([sword, mail], { editable: false });
      expect(fixture.nativeElement.querySelectorAll('.inv-group').length).toBe(2);
      expect(fixture.nativeElement.querySelectorAll('.inv-list button').length).toBe(0);
    });

    it('prints the total weight only when there is some', () => {
      fixture = render([sword]);
      expect(fixture.nativeElement.querySelector('.panel-header')!.textContent).not.toContain('lb');
      fixture.destroy();
      fixture.nativeElement.remove();
      fixture = render([{ ...sword, weight: 3 }]);
      expect(fixture.nativeElement.querySelector('.panel-header')!.textContent).toContain('3 lb');
    });

    it('puts focus back on the row once the saved change has moved it to another group', async () => {
      fixture = render([sword, mail]);
      const el: HTMLElement = fixture.nativeElement;
      const panel = fixture.componentInstance;
      // The host saves and hands the new character back, as the sheet does.
      panel.pcChange.subscribe(pc => { panel.pc = pc; });

      const equip = row(el, 'Longsword').querySelector<HTMLButtonElement>('.inv-action')!;
      equip.focus();
      equip.click();
      fixture.componentRef.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(el.querySelector('.inv-group')!.textContent).toContain('Longsword'); // now under Equipped
      expect(document.activeElement!.getAttribute('aria-label')).toBe('Unequip Longsword');
    });

    it('puts focus on the menu button of a line dropped from its menu', async () => {
      fixture = render([sword, mail]);
      const el: HTMLElement = fixture.nativeElement;
      const panel = fixture.componentInstance;
      panel.pcChange.subscribe(pc => { panel.pc = pc; });

      const line = row(el, 'Longsword');
      line.querySelector<HTMLButtonElement>('.action-menu-trigger')!.click();
      fixture.detectChanges();
      (line.querySelector('[role="menu"]')!.lastElementChild as HTMLButtonElement).click();
      fixture.componentRef.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.activeElement!.getAttribute('aria-label')).toBe('More actions for Longsword');
      expect(row(el, 'Longsword').classList).toContain('dropped');
    });

    it('moves focus into the sell prompt, and back to the menu button on Cancel', async () => {
      fixture = render([{ ...potion, unitCostCp: 5000 }], { shopOpenForMe: true });
      const el: HTMLElement = fixture.nativeElement;
      const line = () => row(el, 'Potion');
      line().querySelector<HTMLButtonElement>('.action-menu-trigger')!.click();
      fixture.detectChanges();
      Array.from(line().querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
        .find(i => i.textContent!.includes('Sell'))!.click();
      fixture.componentRef.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(document.activeElement).toBe(line().querySelector('.sell-qty'));

      Array.from(line().querySelectorAll<HTMLButtonElement>('.sell-confirm button'))
        .find(b => b.textContent!.trim() === 'Cancel')!.click();
      fixture.componentRef.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(document.activeElement!.getAttribute('aria-label')).toBe('More actions for Potion of Healing');
    });
  });
});
