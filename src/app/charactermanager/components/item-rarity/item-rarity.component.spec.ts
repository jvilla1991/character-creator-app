import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ItemRarityComponent } from './item-rarity.component';
import { ItemMagic } from '../../models/item-rarity';

describe('ItemRarityComponent', () => {
  let fixture: ComponentFixture<ItemRarityComponent>;
  let host: HTMLElement;

  function render(item: ItemMagic | null, compact = false): void {
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('compact', compact);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ItemRarityComponent] }).compileComponents();
    fixture = TestBed.createComponent(ItemRarityComponent);
    host = fixture.nativeElement as HTMLElement;
  });

  it('renders nothing at all for a mundane item', () => {
    render({ rarity: null, requiresAttunement: false, attunementNote: null });
    expect(host.children.length).toBe(0);
    expect(host.textContent!.trim()).toBe('');

    render({});
    expect(host.children.length).toBe(0);

    render(null);
    expect(host.children.length).toBe(0);
  });

  it('shows the rarity as a tag', () => {
    render({ rarity: 'VERY_RARE' });
    const tag = host.querySelector('.rarity-tag')!;
    expect(tag.textContent!.trim()).toBe('Very Rare');
    expect(tag.getAttribute('data-rarity')).toBe('VERY_RARE');
    expect(host.querySelector('.attunement-note')).toBeNull();
  });

  it('shows the attunement requirement beside the rarity', () => {
    render({ rarity: 'RARE', requiresAttunement: true, attunementNote: 'by a Sorcerer, Warlock, or Wizard' });
    expect(host.querySelector('.rarity-tag')!.textContent!.trim()).toBe('Rare');
    expect(host.querySelector('.attunement-note')!.textContent!.trim())
      .toBe('Requires attunement by a Sorcerer, Warlock, or Wizard');
  });

  it('shows attunement on its own for an item with no rarity', () => {
    render({ requiresAttunement: true });
    expect(host.querySelector('.rarity-tag')).toBeNull();
    expect(host.querySelector('.attunement-note')!.textContent!.trim()).toBe('Requires attunement');
  });

  it('keeps only the tag when compact, with the requirement as its tooltip and spoken name', () => {
    render({ rarity: 'LEGENDARY', requiresAttunement: true, attunementNote: 'by a paladin' }, true);
    const tag = host.querySelector('.rarity-tag')!;
    expect(host.querySelector('.attunement-note')).toBeNull();
    expect(tag.getAttribute('title')).toBe('Requires attunement by a paladin');
    expect(tag.textContent).toContain('Legendary');
    expect(tag.querySelector('.visually-hidden')!.textContent).toContain('Requires attunement by a paladin');
  });

  it('gives a compact tag no tooltip when the item needs no attunement', () => {
    render({ rarity: 'COMMON' }, true);
    const tag = host.querySelector('.rarity-tag')!;
    expect(tag.hasAttribute('title')).toBeFalse();
    expect(tag.textContent!.trim()).toBe('Common');
  });
});
