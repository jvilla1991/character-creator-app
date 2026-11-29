import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';

import { ItemComposerComponent } from './item-composer.component';
import { AuthoredItem, pcItemFromAuthored } from './authored-item';
import { CatalogItem, pcItemFromCatalog } from '../../models/shop';
import { LootImportPayload } from '../../models/loot';
import { ShopService } from '../../services/shop.service';
import { environment } from '../../../../environments/environment';

/** Tests the component class directly (no TestBed/DOM), per the app convention. */
describe('ItemComposerComponent', () => {
  let component: ItemComposerComponent;
  let shopService: jasmine.SpyObj<ShopService>;

  const catalogLongsword: CatalogItem = {
    itemKey: 'longsword', name: 'Longsword', category: 'WEAPON', costCp: 1500,
    weight: 3, bulk: 2, details: { damage: '1d8 slashing', properties: ['versatile (1d10)'] },
  };

  beforeEach(() => {
    shopService = jasmine.createSpyObj<ShopService>('ShopService', ['getCatalog']);
    shopService.getCatalog.and.returnValue(of([]));
    component = TestBed.runInInjectionContext(() => new ItemComposerComponent(shopService));
  });

  it('loads the catalog for the default category on init', () => {
    shopService.getCatalog.and.returnValue(of([catalogLongsword]));
    component.ngOnInit();
    expect(shopService.getCatalog).toHaveBeenCalledWith('WEAPON');
    expect(component.tab).toBe('catalog');
    expect(component.catalogItems()).toEqual([catalogLongsword]);
  });

  it('emits the full catalog item and qty on a catalog confirm', () => {
    shopService.getCatalog.and.returnValue(of([catalogLongsword]));
    component.ngOnInit();
    component.catalogSelectedKey = 'longsword';
    component.catalogQty = 2;
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));

    component.confirmCatalog();

    expect(emitted).toEqual([{ kind: 'catalog', item: catalogLongsword, qty: 2 }]);
    expect(component.catalogSelectedKey).toBeNull(); // form reset
  });

  it('filters the catalog by the search box', () => {
    component.catalogItems.set([catalogLongsword,
      { ...catalogLongsword, itemKey: 'dagger', name: 'Dagger' }]);
    component.catalogSearch = 'dag';
    expect(component.filteredCatalog.map(i => i.itemKey)).toEqual(['dagger']);
  });

  it('emits a minimal custom item (no attributes typed)', () => {
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));
    component.tab = 'custom';
    component.customName = '  Cracked Dragon Fang  ';
    component.customCategory = 'gear';
    component.customQty = 1;

    component.confirmCustom();

    expect(emitted).toEqual([{ kind: 'custom', name: 'Cracked Dragon Fang', category: 'gear', qty: 1 }]);
  });

  it('carries value/weight/notes and the weapon stat on a custom weapon', () => {
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));
    component.customName = 'Flametongue';
    component.customCategory = 'weapon';
    component.customQty = 1;
    component.customValueGp = 50;
    component.customWeight = 3;
    component.customDamage = '1d8 slashing + 2d6 fire';
    component.customArmorClass = 'ignored for a weapon';
    component.customNotes = ' Ignites on command. ';

    component.confirmCustom();

    expect(emitted).toEqual([{
      kind: 'custom', name: 'Flametongue', category: 'weapon', qty: 1,
      valueGp: 50, weight: 3, damage: '1d8 slashing + 2d6 fire', notes: 'Ignites on command.',
    }]);
  });

  it('carries armor class on a custom armor item', () => {
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));
    component.customName = 'Mithral Plate';
    component.customCategory = 'armor';
    component.customArmorClass = '18';

    component.confirmCustom();

    expect(emitted).toEqual([{
      kind: 'custom', name: 'Mithral Plate', category: 'armor', qty: 1, armorClass: '18',
    }]);
  });

  it('carries an explicit bulk from the custom form, and none when the field is blank', () => {
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));
    component.customName = 'Ten-foot Pole';
    component.customWeight = 7;
    component.customBulk = 6;
    component.confirmCustom();
    expect(emitted[0]).toEqual({ kind: 'custom', name: 'Ten-foot Pole', category: 'gear', qty: 1, weight: 7, bulk: 6 });
    expect(component.customBulk).toBeNull(); // form reset

    component.customName = 'Rope';
    component.confirmCustom();
    expect('bulk' in emitted[1]).toBeFalse();
  });

  it('blocks a custom confirm with a blank name', () => {
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));
    component.customName = '   ';
    component.confirmCustom();
    expect(emitted.length).toBe(0);
  });

  it('cancel resets the form and emits cancelled', () => {
    let cancelled = 0;
    component.cancelled.subscribe(() => cancelled++);
    component.customName = 'Half-typed';
    component.cancel();
    expect(cancelled).toBe(1);
    expect(component.customName).toBe('');
  });

  // --- JSON tab ---
  // The shared paste box (JsonImportComponent) checks the text and looks the
  // keys up; the composer only turns its confirmed lines into one batch.

  describe('JSON tab', () => {
    const catalogRations: CatalogItem = {
      itemKey: 'rations', name: 'Rations', category: 'GEAR', costCp: 50, weight: 2, bulk: 1,
      details: {},
    };
    const catalog = new Map<string, CatalogItem>([['longsword', catalogLongsword], ['rations', catalogRations]]);
    const confirm = (items: LootImportPayload['items']) =>
      component.onJsonConfirmed({ loot: { items }, shop: null, catalog });
    let batches: AuthoredItem[][];

    beforeEach(() => {
      batches = [];
      component.itemsAuthored.subscribe(b => batches.push(b));
      component.tab = 'json';
    });

    it('emits catalog and custom lines as one batch, in the order written', () => {
      confirm([
        { key: 'rations', qty: 10 },
        { name: 'Cracked Fang' },
        { key: 'longsword' },
        { name: 'Flametongue', category: 'weapon', qty: 2, valueGp: 5000, weight: 3,
          damage: '1d8 slashing + 2d6 fire', notes: 'Ignites on command.' },
        { name: 'Mithral Plate', category: 'armor', armorClass: '18' },
      ]);

      expect(batches).toEqual([[
        { kind: 'catalog', item: catalogRations, qty: 10 },
        { kind: 'custom', name: 'Cracked Fang', category: 'gear', qty: 1 },
        { kind: 'catalog', item: catalogLongsword, qty: 1 },
        { kind: 'custom', name: 'Flametongue', category: 'weapon', qty: 2, valueGp: 5000, weight: 3,
          damage: '1d8 slashing + 2d6 fire', notes: 'Ignites on command.' },
        { kind: 'custom', name: 'Mithral Plate', category: 'armor', qty: 1, armorClass: '18' },
      ]]);
      expect(component.tab).toBe('catalog'); // form reset after a successful paste
    });

    it('never asks the shop service for the catalog itself, the paste box brings it', () => {
      confirm([{ key: 'longsword' }]);
      expect(shopService.getCatalog).not.toHaveBeenCalled();
    });

    it('carries an explicit bulk from a pasted line', () => {
      confirm([{ name: 'Ten-foot Pole', weight: 7, bulk: 6 }, { name: 'Rope', weight: 10 }]);
      expect(batches[0]).toEqual([
        { kind: 'custom', name: 'Ten-foot Pole', category: 'gear', qty: 1, weight: 7, bulk: 6 },
        { kind: 'custom', name: 'Rope', category: 'gear', qty: 1, weight: 10 },
      ]);
    });

    it('leaves a stat off a line whose category does not carry it', () => {
      confirm([{ name: 'Odd Rock', category: 'gear', damage: '1d4', armorClass: '12' }]);
      expect(batches[0]).toEqual([{ kind: 'custom', name: 'Odd Rock', category: 'gear', qty: 1 }]);
    });

    it('emits nothing for a paste with no usable line', () => {
      confirm([]);
      component.onJsonConfirmed({ loot: null, shop: null, catalog });
      confirm([{ key: 'not-in-the-catalog' }]);
      expect(batches.length).toBe(0);
      expect(component.tab).toBe('json'); // nothing granted, so the form stays put
    });
  });

  it('starts on the custom tab in demo mode (no catalog)', () => {
    // demoMode is captured at construction; build a component that reads it as true.
    spyOnProperty(environment, 'demoMode', 'get').and.returnValue(true);
    const demoComponent = TestBed.runInInjectionContext(() => new ItemComposerComponent(shopService));

    demoComponent.ngOnInit();

    expect(demoComponent.tab).toBe('custom');
    expect(shopService.getCatalog).not.toHaveBeenCalled();
  });
});

describe('pcItemFromAuthored', () => {
  const catalogLongsword: CatalogItem = {
    itemKey: 'longsword', name: 'Longsword', category: 'WEAPON', costCp: 1500,
    weight: 3, bulk: 2, details: { damage: '1d8 slashing', properties: ['versatile (1d10)'] },
  };

  it('denormalizes a catalog pick like the backend (flatten details, base fields win)', () => {
    expect(pcItemFromAuthored({ kind: 'catalog', item: catalogLongsword, qty: 2 })).toEqual({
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
  });

  it('maps a bare custom item — bulk stamped at the unknown-weight default', () => {
    expect(pcItemFromAuthored({ kind: 'custom', name: 'Cracked Dragon Fang', category: 'gear', qty: 1 }))
      .toEqual({ name: 'Cracked Dragon Fang', category: 'gear', qty: 1, bulk: 1 });
  });

  it('maps a full custom weapon — value → unitCostCp, weight-band bulk, damage, notes', () => {
    expect(pcItemFromAuthored({
      kind: 'custom', name: 'Flametongue', category: 'weapon', qty: 1,
      valueGp: 50, weight: 3, damage: '1d8 slashing + 2d6 fire', notes: 'Ignites.',
    })).toEqual({
      name: 'Flametongue', category: 'weapon', qty: 1,
      unitCostCp: 5000, weight: 3, bulk: 2, // 3 lb → the ≤5 lb band
      damage: '1d8 slashing + 2d6 fire', notes: 'Ignites.',
    });
  });

  it('keeps the DM\'s own bulk over the weight band', () => {
    // 7 lb would band to 3; a ten-foot pole is far more awkward than that.
    expect(pcItemFromAuthored({ kind: 'custom', name: 'Ten-foot Pole', category: 'gear', qty: 1, weight: 7, bulk: 6 }))
      .toEqual({ name: 'Ten-foot Pole', category: 'gear', qty: 1, weight: 7, bulk: 6 });
    expect(pcItemFromAuthored({ kind: 'custom', name: 'Feather', category: 'gear', qty: 1, bulk: 0 }).bulk).toBe(0);
  });

  it('maps custom armor with its armor class', () => {
    expect(pcItemFromAuthored({
      kind: 'custom', name: 'Mithral Plate', category: 'armor', qty: 1, armorClass: '18',
    })).toEqual({ name: 'Mithral Plate', category: 'armor', qty: 1, bulk: 1, armorClass: '18' });
  });

  it('denormalizes a TRANSPORT catalog pick — fractional-safe bulk and ride notes intact', () => {
    const pony: CatalogItem = {
      itemKey: 'pony', name: 'Pony', category: 'TRANSPORT', costCp: 3000,
      bulk: 20, details: { notes: 'Mount — Medium, speed 40 ft, carries 20 slots' },
    };
    expect(pcItemFromAuthored({ kind: 'catalog', item: pony, qty: 1 })).toEqual({
      catalogKey: 'pony',
      name: 'Pony',
      category: 'transport',
      qty: 1,
      unitCostCp: 3000,
      bulk: 20,
      notes: 'Mount — Medium, speed 40 ft, carries 20 slots',
    });
  });
});

// --- Magic items: rarity tags, the rarity filter, artifacts ---

const MUNDANE_LONGSWORD: CatalogItem = {
  itemKey: 'longsword', name: 'Longsword', category: 'WEAPON', costCp: 1500,
  weight: 3, bulk: 2, details: { damage: '1d8 slashing' },
};
const MUNDANE_DAGGER: CatalogItem = {
  itemKey: 'dagger', name: 'Dagger', category: 'WEAPON', costCp: 200,
  weight: 1, bulk: 1, details: { damage: '1d4 piercing' }, rarity: null, requiresAttunement: false, attunementNote: null,
};
const STAFF_RARE: CatalogItem = {
  itemKey: 'staff-of-skulls-rare', name: 'Staff of Skulls (Rare)', category: 'WEAPON', costCp: 400000,
  weight: 4, bulk: 2, details: { damage: '1d6 bludgeoning', notes: 'The staff has 7 charges.' },
  rarity: 'RARE', requiresAttunement: true, attunementNote: 'by a Sorcerer, Warlock, or Wizard',
};
const STAFF_LEGENDARY: CatalogItem = {
  ...STAFF_RARE, itemKey: 'staff-of-skulls-legendary', name: 'Staff of Skulls (Legendary)',
  costCp: 5000000, rarity: 'LEGENDARY',
};
const SPARK_BLADE: CatalogItem = {
  itemKey: 'spark-blade', name: 'Spark Blade', category: 'WEAPON', costCp: 10000,
  weight: 2, bulk: 1, details: { damage: '1d6 slashing' }, rarity: 'COMMON', requiresAttunement: false,
};
const WORLD_ENDER: CatalogItem = {
  itemKey: 'world-ender', name: 'World Ender', category: 'WEAPON', costCp: 0,
  weight: 6, bulk: 3, details: { damage: '2d6 slashing' }, rarity: 'ARTIFACT', requiresAttunement: true,
};
const MAGIC_LIST = [MUNDANE_LONGSWORD, MUNDANE_DAGGER, STAFF_RARE, STAFF_LEGENDARY, SPARK_BLADE, WORLD_ENDER];

describe('ItemComposerComponent: magic items', () => {
  let shopService: jasmine.SpyObj<ShopService>;

  function create(items: CatalogItem[], forShop = false) {
    shopService.getCatalog.and.returnValue(of(items));
    const fixture = TestBed.createComponent(ItemComposerComponent);
    fixture.componentRef.setInput('forShop', forShop);
    fixture.detectChanges();
    return fixture;
  }

  const rows = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('.composer-option'));
  const row = (el: HTMLElement, name: string) => rows(el).find(r => r.textContent!.includes(name))!;

  beforeEach(() => {
    shopService = jasmine.createSpyObj<ShopService>('ShopService', ['getCatalog']);
    TestBed.configureTestingModule({
      imports: [ItemComposerComponent],
      providers: [{ provide: ShopService, useValue: shopService }],
    });
  });

  it('shows no rarity filter and no tag for a list of mundane items', () => {
    const fixture = create([MUNDANE_LONGSWORD, MUNDANE_DAGGER]);
    const el: HTMLElement = fixture.nativeElement;
    expect(fixture.componentInstance.rarityOptions()).toEqual([]);
    expect(el.querySelector('select.composer-rarity')).toBeNull();
    expect(rows(el).length).toBe(2);
    expect(el.querySelector('.rarity-tag')).toBeNull();
    expect(el.querySelector('.attunement-note')).toBeNull();
    expect(row(el, 'Longsword').querySelector('.composer-option-meta')!.textContent!.trim()).toBe('15 gp · 2 bulk');
  });

  it('tags a magic item with its rarity and attunement, and leaves the mundane rows bare', () => {
    const el: HTMLElement = create(MAGIC_LIST).nativeElement;
    const staff = row(el, 'Staff of Skulls (Rare)');
    expect(staff.querySelector('.rarity-tag')!.textContent!.trim()).toBe('Rare');
    expect(staff.querySelector('.attunement-note')!.textContent!.trim())
      .toBe('Requires attunement by a Sorcerer, Warlock, or Wizard');
    expect(row(el, 'Spark Blade').querySelector('.rarity-tag')!.textContent!.trim()).toBe('Common');
    expect(row(el, 'Spark Blade').querySelector('.attunement-note')).toBeNull();
    expect(row(el, 'Longsword').querySelector('.rarity-tag')).toBeNull();
    expect(row(el, 'Dagger').querySelector('.rarity-tag')).toBeNull();
  });

  it('offers All, Mundane and each rarity that is in the list, in rarity order', () => {
    const fixture = create(MAGIC_LIST);
    const options = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLOptionElement>('select.composer-rarity option'));
    expect(options.map(o => o.textContent!.trim()))
      .toEqual(['All rarities', 'Mundane', 'Common', 'Rare', 'Legendary', 'Artifact']);
    expect(options.map(o => o.value)).toEqual(['ALL', 'MUNDANE', 'COMMON', 'RARE', 'LEGENDARY', 'ARTIFACT']);
  });

  it('filters by rarity, together with the search box', () => {
    const component = create(MAGIC_LIST).componentInstance;
    const keys = () => component.filteredCatalog.map(i => i.itemKey);

    expect(keys().length).toBe(6);
    component.rarityFilter = 'MUNDANE';
    expect(keys()).toEqual(['longsword', 'dagger']);
    component.rarityFilter = 'RARE';
    expect(keys()).toEqual(['staff-of-skulls-rare']);
    component.rarityFilter = 'ALL';
    component.catalogSearch = 'staff';
    expect(keys()).toEqual(['staff-of-skulls-rare', 'staff-of-skulls-legendary']);
    component.rarityFilter = 'LEGENDARY';
    expect(keys()).toEqual(['staff-of-skulls-legendary']);
    component.rarityFilter = 'MUNDANE';
    expect(keys()).toEqual([]);
  });

  it('unpicks an item the filter hides, and keeps one it still shows', () => {
    const component = create(MAGIC_LIST).componentInstance;
    component.catalogSelectedKey = 'staff-of-skulls-rare';
    component.rarityFilter = 'RARE';
    component.onRarityFilterChange();
    expect(component.catalogSelectedKey).toBe('staff-of-skulls-rare');
    component.rarityFilter = 'MUNDANE';
    component.onRarityFilterChange();
    expect(component.catalogSelectedKey).toBeNull();
  });

  it('goes back to All when the next category has no item of the picked rarity', () => {
    const component = create(MAGIC_LIST).componentInstance;
    component.rarityFilter = 'LEGENDARY';
    shopService.getCatalog.and.returnValue(of([MUNDANE_LONGSWORD, STAFF_RARE]));
    component.loadCatalog();
    expect(component.rarityFilter).toBe('ALL');

    component.rarityFilter = 'RARE';
    component.loadCatalog();
    expect(component.rarityFilter).toBe('RARE'); // still offered, so it stays

    component.rarityFilter = 'MUNDANE';
    shopService.getCatalog.and.returnValue(of([MUNDANE_LONGSWORD]));
    component.loadCatalog();
    expect(component.rarityFilter).toBe('ALL'); // the filter is hidden for this list
  });

  it('clears the rarity filter with the rest of the form after a pick', () => {
    const component = create(MAGIC_LIST).componentInstance;
    component.rarityFilter = 'RARE';
    component.catalogSelectedKey = 'staff-of-skulls-rare';
    const emitted: AuthoredItem[] = [];
    component.itemAuthored.subscribe(i => emitted.push(i));
    component.confirmCatalog();
    expect(emitted).toEqual([{ kind: 'catalog', item: STAFF_RARE, qty: 1 }]);
    expect(component.rarityFilter).toBe('ALL');
  });

  describe('artifacts', () => {
    it('stay in the grant and loot pickers, with no price', () => {
      const fixture = create(MAGIC_LIST);
      const el: HTMLElement = fixture.nativeElement;
      const artifact = row(el, 'World Ender');
      expect(artifact.querySelector('.rarity-tag')!.textContent!.trim()).toBe('Artifact');
      expect(artifact.querySelector('.composer-option-meta')!.textContent!.trim()).toBe('3 bulk');
      expect(fixture.componentInstance.optionMeta(WORLD_ENDER)).toBe('3 bulk');
      // Anything else keeps its price, a free mundane item included.
      expect(fixture.componentInstance.optionMeta(STAFF_RARE)).toBe('4000 gp · 2 bulk');
      expect(fixture.componentInstance.optionMeta({ ...MUNDANE_DAGGER, costCp: 0 })).toBe('0 cp · 1 bulk');
    });

    it('can be granted', () => {
      const component = create(MAGIC_LIST).componentInstance;
      const emitted: AuthoredItem[] = [];
      component.itemAuthored.subscribe(i => emitted.push(i));
      component.catalogSelectedKey = 'world-ender';
      component.confirmCatalog();
      expect(emitted).toEqual([{ kind: 'catalog', item: WORLD_ENDER, qty: 1 }]);
    });

    it('are left out of a shop picker and its rarity filter', () => {
      const fixture = create(MAGIC_LIST, true);
      const el: HTMLElement = fixture.nativeElement;
      expect(rows(el).length).toBe(5);
      expect(rows(el).some(r => r.textContent!.includes('World Ender'))).toBeFalse();
      expect(fixture.componentInstance.rarityOptions()).toEqual(['COMMON', 'RARE', 'LEGENDARY']);
      expect(Array.from(el.querySelectorAll<HTMLOptionElement>('select.composer-rarity option')).map(o => o.value))
        .not.toContain('ARTIFACT');
    });

    it('cannot be added to a shop even with its key picked', () => {
      const component = create(MAGIC_LIST, true).componentInstance;
      const emitted: AuthoredItem[] = [];
      component.itemAuthored.subscribe(i => emitted.push(i));
      component.catalogSelectedKey = 'world-ender';
      component.confirmCatalog();
      expect(emitted).toEqual([]);
    });

    it('hide the filter in a shop when they were the only magic items', () => {
      const fixture = create([MUNDANE_LONGSWORD, WORLD_ENDER], true);
      expect((fixture.nativeElement as HTMLElement).querySelector('select.composer-rarity')).toBeNull();
      expect(fixture.componentInstance.filteredCatalog).toEqual([MUNDANE_LONGSWORD]);
    });
  });
});

describe('pcItemFromCatalog: magic items', () => {
  it('stamps the rarity, the attunement and its restriction on a granted magic item', () => {
    expect(pcItemFromCatalog(STAFF_RARE, 1)).toEqual({
      catalogKey: 'staff-of-skulls-rare',
      name: 'Staff of Skulls (Rare)',
      category: 'weapon',
      qty: 1,
      unitCostCp: 400000,
      weight: 4,
      bulk: 2,
      rarity: 'RARE',
      requiresAttunement: true,
      attunementNote: 'by a Sorcerer, Warlock, or Wizard',
      damage: '1d6 bludgeoning',
      notes: 'The staff has 7 charges.',
    });
  });

  it('stamps only the rarity on a magic item that needs no attunement', () => {
    const line = pcItemFromCatalog(SPARK_BLADE, 2);
    expect(line.rarity).toBe('COMMON');
    expect('requiresAttunement' in line).toBeFalse();
    expect('attunementNote' in line).toBeFalse();
  });

  it('leaves a mundane line exactly as it was, whether the fields are absent or empty', () => {
    expect(pcItemFromCatalog(MUNDANE_LONGSWORD, 1)).toEqual({
      catalogKey: 'longsword', name: 'Longsword', category: 'weapon', qty: 1,
      unitCostCp: 1500, weight: 3, bulk: 2, damage: '1d8 slashing',
    });
    const dagger = pcItemFromCatalog(MUNDANE_DAGGER, 1);
    expect(Object.keys(dagger).sort())
      .toEqual(['bulk', 'catalogKey', 'category', 'damage', 'name', 'qty', 'unitCostCp', 'weight']);
  });

  it('goes through pcItemFromAuthored unchanged, so a JSON paste of a catalog key is stamped too', () => {
    expect(pcItemFromAuthored({ kind: 'catalog', item: STAFF_LEGENDARY, qty: 1 }).rarity).toBe('LEGENDARY');
    expect(pcItemFromAuthored({ kind: 'catalog', item: WORLD_ENDER, qty: 1 }))
      .toEqual(jasmine.objectContaining({ rarity: 'ARTIFACT', requiresAttunement: true, unitCostCp: 0 }));
  });
});
