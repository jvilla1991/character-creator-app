import { SpellPickerComponent, spellLevelLabel } from './spell-picker.component';
import { TestBed } from '@angular/core/testing';
import { DndSpell } from '../../models/dnd-api.types';

function dndSpell(level: number, name: string): DndSpell {
  return {
    name, level, school: 'evocation', classes: ['bard'], actionType: '1 action',
    concentration: false, ritual: false, range: '60 feet', components: ['v'],
    duration: 'Instantaneous', description: '',
  };
}

/** Captures the most recent selectedChange emission without tripping TS's narrowing on reassignment. */
function captureEmissions(component: SpellPickerComponent): { value: DndSpell[] | null } {
  const box: { value: DndSpell[] | null } = { value: null };
  component.selectedChange.subscribe(v => { box.value = v; });
  return box;
}

describe('SpellPickerComponent', () => {
  let component: SpellPickerComponent;

  beforeEach(() => {
    component = TestBed.runInInjectionContext(() => new SpellPickerComponent());
  });

  // --- search filter ---

  it('shows all candidates with no search and no limits', () => {
    component.spells = [dndSpell(0, 'Light'), dndSpell(1, 'Heroism')];
    expect(component.filteredSpells.map(s => s.name)).toEqual(['Light', 'Heroism']);
  });

  it('filters by a case-insensitive name substring', () => {
    component.spells = [dndSpell(1, 'Hold Person'), dndSpell(1, 'Heroism')];
    component.search = 'her';
    expect(component.filteredSpells.map(s => s.name)).toEqual(['Heroism']);
  });

  // --- kind hidden at limit 0 (current filteredSpells semantics) ---

  it('hides cantrips when cantripLimit is 0', () => {
    component.spells = [dndSpell(0, 'Light'), dndSpell(1, 'Heroism')];
    component.cantripLimit = 0;
    component.spellLimit = 2;
    expect(component.filteredSpells.map(s => s.name)).toEqual(['Heroism']);
  });

  it('hides leveled spells when spellLimit is 0', () => {
    component.spells = [dndSpell(0, 'Light'), dndSpell(1, 'Heroism')];
    component.cantripLimit = 1;
    component.spellLimit = 0;
    expect(component.filteredSpells.map(s => s.name)).toEqual(['Light']);
  });

  // --- limit enforcement ---

  it('rejects toggling on past the limit for that kind', () => {
    const spells = [dndSpell(1, 'A'), dndSpell(1, 'B'), dndSpell(1, 'C')];
    component.spells = spells;
    component.spellLimit = 2;
    component.selected = [];

    const box = captureEmissions(component);

    component.toggle(spells[0]);
    component.selected = box.value ?? [];
    component.toggle(spells[1]);
    component.selected = box.value ?? [];

    expect(component.selected.length).toBe(2);

    component.toggle(spells[2]); // exceeds the limit -> ignored, no new emit
    expect(box.value?.length).toBe(2);
  });

  it('allows deselecting even when already at the limit', () => {
    const spells = [dndSpell(1, 'A'), dndSpell(1, 'B')];
    component.spells = spells;
    component.spellLimit = 2;
    component.selected = spells;

    const box = captureEmissions(component);

    component.toggle(spells[0]);

    expect(box.value).toEqual([spells[1]]);
  });

  it('rejects toggling on a cantrip past cantripLimit independently of spellLimit', () => {
    const cantrips = [dndSpell(0, 'Light'), dndSpell(0, 'Fire Bolt')];
    component.spells = cantrips;
    component.cantripLimit = 1;
    component.spellLimit = 5;
    component.selected = [cantrips[0]];

    const box = captureEmissions(component);

    component.toggle(cantrips[1]);

    expect(box.value).toBeNull();
  });

  // --- unlimited when null ---

  it('never blocks selection when the relevant limit is null', () => {
    const spells = [dndSpell(1, 'A'), dndSpell(1, 'B'), dndSpell(1, 'C')];
    component.spells = spells;
    component.spellLimit = null;
    component.selected = [spells[0], spells[1]];

    const box = captureEmissions(component);

    component.toggle(spells[2]);

    expect(box.value).toEqual([spells[0], spells[1], spells[2]]);
  });

  it('never hides a kind when the limit is null', () => {
    component.spells = [dndSpell(0, 'Light'), dndSpell(1, 'Heroism')];
    component.cantripLimit = null;
    component.spellLimit = null;
    expect(component.filteredSpells.map(s => s.name)).toEqual(['Light', 'Heroism']);
  });

  // --- emits a new array ---

  it('emits a new array reference on toggle-on', () => {
    const spells = [dndSpell(1, 'A')];
    component.spells = spells;
    component.selected = [];

    const box = captureEmissions(component);

    component.toggle(spells[0]);

    expect(box.value).not.toBe(component.selected);
    expect(box.value).toEqual([spells[0]]);
  });

  it('emits a new array reference on toggle-off', () => {
    const spells = [dndSpell(1, 'A')];
    component.spells = spells;
    component.selected = spells;

    const box = captureEmissions(component);

    component.toggle(spells[0]);

    expect(box.value).not.toBe(component.selected);
    expect(box.value).toEqual([]);
  });

  // --- isSelected ---

  it('reports selection state by spell name', () => {
    const spells = [dndSpell(1, 'A'), dndSpell(1, 'B')];
    component.selected = [spells[0]];
    expect(component.isSelected(spells[0])).toBeTrue();
    expect(component.isSelected(spells[1])).toBeFalse();
  });

  // --- content-source filter (Base Game / World of Warcraft / Arcana Unleashed) ---

  describe('source filter', () => {
    const wow = (name: string): DndSpell => ({ ...dndSpell(1, name), classes: [], source: 'World of Warcraft' });

    const arcana = (name: string): DndSpell => ({ ...dndSpell(1, name), source: 'Arcana Unleashed' });

    beforeEach(() => {
      component.spells = [dndSpell(1, 'Bless'), wow('Death Grip'), arcana('Battle Familiar')];
    });

    it('shows every source by default', () => {
      expect(component.filteredSpells.map(s => s.name)).toEqual(['Bless', 'Death Grip', 'Battle Familiar']);
      expect(component.noSourcesEnabled).toBeFalse();
    });

    it('hides World of Warcraft spells when that source is unchecked', () => {
      component.toggleSource('World of Warcraft');
      expect(component.filteredSpells.map(s => s.name)).toEqual(['Bless', 'Battle Familiar']);
    });

    it('hides Arcana Unleashed spells when that source is unchecked', () => {
      component.toggleSource('Arcana Unleashed');
      expect(component.filteredSpells.map(s => s.name)).toEqual(['Bless', 'Death Grip']);
    });

    it('hides base spells (no source = Base Game) when Base Game is unchecked', () => {
      component.toggleSource('Base Game');
      expect(component.filteredSpells.map(s => s.name)).toEqual(['Death Grip', 'Battle Familiar']);
    });

    it('still shows one book with the other two unchecked, and does not call the list empty by choice', () => {
      component.toggleSource('Base Game');
      component.toggleSource('World of Warcraft');
      expect(component.filteredSpells.map(s => s.name)).toEqual(['Battle Familiar']);
      expect(component.noSourcesEnabled).toBeFalse();
    });

    it('shows nothing — and flags it — with every source unchecked', () => {
      component.toggleSource('Base Game');
      component.toggleSource('World of Warcraft');
      component.toggleSource('Arcana Unleashed');
      expect(component.filteredSpells).toEqual([]);
      expect(component.noSourcesEnabled).toBeTrue();
    });

    it('re-enables a source when toggled back on', () => {
      component.toggleSource('World of Warcraft');
      component.toggleSource('World of Warcraft');
      expect(component.filteredSpells.length).toBe(3);
    });
  });
});

describe('SpellPickerComponent (ELI5 summaries)', () => {
  const candidates = (): DndSpell[] => [
    { ...dndSpell(1, 'Bless'), eli5: 'Up to three creatures add 1d4 to attack rolls and saves.' },
    dndSpell(1, 'Homebrew Zap'), // no summary written
  ];

  function render(showEli5: boolean): HTMLElement {
    const fixture = TestBed.createComponent(SpellPickerComponent);
    fixture.componentRef.setInput('spells', candidates());
    fixture.componentRef.setInput('showEli5', showEli5);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows no summaries by default', () => {
    expect(render(false).querySelectorAll('.spell-eli5').length).toBe(0);
  });

  it('shows the one-sentence summary under spells that have one when showEli5 is set', () => {
    const summaries = Array.from(render(true).querySelectorAll('.spell-eli5')).map(el => el.textContent!.trim());

    expect(summaries).toEqual(['Up to three creatures add 1d4 to attack rolls and saves.']);
  });
});

describe('SpellPickerComponent (spell-level filters)', () => {
  let component: SpellPickerComponent;

  /** `count` spells of one level, named "L<level>-<n>". */
  const many = (level: number, count: number) =>
    Array.from({ length: count }, (_, i) => dndSpell(level, `L${level}-${i + 1}`));

  beforeEach(() => {
    component = TestBed.runInInjectionContext(() => new SpellPickerComponent());
  });

  it('names a level the way the sheet does', () => {
    expect([0, 1, 2, 3, 4, 9].map(spellLevelLabel)).toEqual(['Cantrips', '1st', '2nd', '3rd', '4th', '9th']);
  });

  it('offers no filters unless the host asks for them', () => {
    component.spells = [...many(1, 10), ...many(2, 10)];
    expect(component.levels).toEqual([]);
    expect(component.activeLevel).toBe('all');
    expect(component.filteredSpells.length).toBe(20);
  });

  it('offers no filters for a list of one level', () => {
    component.levelFilter = true;
    component.spells = many(0, 30);
    expect(component.levels).toEqual([]);
    expect(component.filteredSpells.length).toBe(30);
  });

  it('lists each level once, lowest first, and leaves out a kind the host does not allow', () => {
    component.levelFilter = true;
    component.spells = [...many(3, 2), ...many(0, 2), ...many(1, 2)];
    expect(component.levels).toEqual([0, 1, 3]);
    component.cantripLimit = 0;
    expect(component.levels).toEqual([1, 3]);
  });

  it('shows a short list whole', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 6), ...many(2, 6)];
    expect(component.activeLevel).toBe('all');
    expect(component.filteredSpells.length).toBe(12);
  });

  it('opens a long list on its highest level', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 40), ...many(2, 40), ...many(3, 16)];
    expect(component.activeLevel).toBe(3);
    expect(component.filteredSpells.map(s => s.level)).toEqual(Array(16).fill(3));
  });

  it('shows the level that is picked, and every level on All', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 40), ...many(2, 40), ...many(3, 16)];
    component.setLevel(1);
    expect(component.activeLevel).toBe(1);
    expect(component.filteredSpells.length).toBe(40);
    component.setLevel('all');
    expect(component.filteredSpells.length).toBe(96);
  });

  it('searches every level, and goes back to the level when the search is cleared', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 40), ...many(2, 40), ...many(3, 16)];
    component.setLevel(2);
    component.search = 'L1-4';
    expect(component.activeLevel).toBe('all');
    expect(component.filteredSpells.map(s => s.name)).toEqual(['L1-4', 'L1-40']);
    component.search = 'L1-40';
    expect(component.activeLevel).toBe('all');
    component.search = '';
    expect(component.activeLevel).toBe(2);
  });

  it('keeps a level picked during a search once the search is cleared', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 40), ...many(2, 40), ...many(3, 16)];
    component.search = 'L';
    component.setLevel(1);
    component.search = '';
    expect(component.activeLevel).toBe(1);
  });

  it('falls back to the default when the picked level is no longer on offer', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 40), ...many(2, 40), ...many(3, 16)];
    component.setLevel(3);
    component.spells = [...many(1, 40), ...many(2, 40)];
    expect(component.activeLevel).toBe(2);
  });

  it('does not let the filters hide what a limit would block or allow', () => {
    component.levelFilter = true;
    component.spells = [...many(1, 40), ...many(2, 40)];
    component.spellLimit = 1;
    const box = captureEmissions(component);
    component.setLevel(1);
    component.toggle(component.filteredSpells[0]);
    expect(box.value!.map(s => s.name)).toEqual(['L1-1']);
  });

  describe('as rendered', () => {
    function render(inputs: Record<string, unknown>) {
      const fixture = TestBed.createComponent(SpellPickerComponent);
      for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const chips = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.spell-level'));
      return { fixture, el, chips };
    }

    it('draws one pressed filter in a labelled group, and the list follows a click', () => {
      const { fixture, el, chips } = render({ spells: [...many(1, 20), ...many(2, 5)], levelFilter: true });
      expect(el.querySelector('.spell-levels')!.getAttribute('role')).toBe('group');
      expect(el.querySelector('.spell-levels')!.getAttribute('aria-label')).toBe('Spell level');
      expect(chips().map(c => `${c.textContent!.trim()}:${c.getAttribute('aria-pressed')}`))
        .toEqual(['All:false', '1st:false', '2nd:true']);
      expect(el.querySelectorAll('.spell-option').length).toBe(5);

      chips()[1].click();
      fixture.detectChanges();
      expect(chips().map(c => c.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
      expect(el.querySelectorAll('.spell-option').length).toBe(20);
    });

    it('draws no filters by default, and keeps its own scroll box', () => {
      const { el } = render({ spells: [...many(1, 20), ...many(2, 5)] });
      expect(el.querySelector('.spell-levels')).toBeNull();
      expect(el.querySelector('.spell-list')!.classList.contains('flow')).toBeFalse();
      expect(el.querySelectorAll('.spell-option').length).toBe(25);
    });

    it('runs its full length when the host scrolls', () => {
      const { el } = render({ spells: many(1, 3), flow: true });
      expect(el.querySelector('.spell-list')!.classList.contains('flow')).toBeTrue();
    });

    it('says so when a search matches nothing', () => {
      const { fixture, el } = render({ spells: many(1, 3) });
      fixture.componentInstance.search = 'zzz';
      fixture.componentRef.setInput('loading', false);
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      expect(el.querySelector('.spell-list [role="status"]')!.textContent!.trim()).toBe('No spell matches that search.');
    });
  });
});
