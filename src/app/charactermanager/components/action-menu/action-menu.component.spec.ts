import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActionMenuComponent, ActionMenuItem } from './action-menu.component';

describe('ActionMenuComponent', () => {
  let fixture: ComponentFixture<ActionMenuComponent>;
  let chosen: string[];

  const ITEMS: ActionMenuItem[] = [
    { id: 'give', label: 'Give', icon: 'M2 8h10' },
    { id: 'attune', label: 'Attune', disabled: true, hint: 'Already attuned to 3 items.' },
    { id: 'drop', label: 'Drop', danger: true },
  ];

  const el = (): HTMLElement => fixture.nativeElement;
  const trigger = () => el().querySelector<HTMLButtonElement>('.action-menu-trigger')!;
  const panel = () => el().querySelector<HTMLElement>('[role="menu"]');
  const items = () => Array.from(el().querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  const key = (target: HTMLElement, k: string) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };

  function open(): void {
    trigger().click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ActionMenuComponent] });
    fixture = TestBed.createComponent(ActionMenuComponent);
    fixture.componentRef.setInput('label', 'More actions for Longsword');
    fixture.componentRef.setInput('items', ITEMS);
    chosen = [];
    fixture.componentInstance.chosen.subscribe(a => chosen.push(a));
    document.body.appendChild(el());
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    el().remove();
  });

  it('is a menu button named by its label, closed to start with', () => {
    expect(trigger().getAttribute('aria-label')).toBe('More actions for Longsword');
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().hasAttribute('aria-controls')).toBeFalse();
    expect(panel()).toBeNull();
  });

  it('opens a menu with the same name, tied to the button, and focuses the first item', async () => {
    open();
    await fixture.whenStable();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(panel()!.id);
    expect(panel()!.getAttribute('aria-label')).toBe('More actions for Longsword');
    expect(document.activeElement).toBe(items()[0]);
  });

  it('lists the items in order, with a divider above the first destructive one', () => {
    open();
    expect(items().map(i => i.querySelector('.action-menu-label')!.textContent!.trim())).toEqual(['Give', 'Attune', 'Drop']);
    const drop = items()[2];
    expect(drop.classList).toContain('danger');
    expect(drop.previousElementSibling!.getAttribute('role')).toBe('separator');
    expect(el().querySelectorAll('.action-menu-divider').length).toBe(1);
  });

  it('draws no divider when the destructive item is the only one', () => {
    fixture.componentRef.setInput('items', [{ id: 'discard', label: 'Discard', danger: true }]);
    open();
    expect(el().querySelector('.action-menu-divider')).toBeNull();
  });

  it('draws an icon only for an item that has one', () => {
    open();
    expect(items()[0].querySelector('svg path')!.getAttribute('d')).toBe('M2 8h10');
    expect(items()[2].querySelector('svg')).toBeNull();
  });

  it('reports the chosen item, closes and hands focus back to the button', () => {
    open();
    items()[0].click();
    fixture.detectChanges();
    expect(chosen).toEqual(['give']);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('keeps an item that is off in the list, says why, and does nothing when it is chosen', () => {
    open();
    const attune = items()[1];
    expect(attune.getAttribute('aria-disabled')).toBe('true');
    expect(attune.disabled).toBeFalse(); // still reachable with the arrow keys
    const hint = el().querySelector('#' + attune.getAttribute('aria-describedby'))!;
    expect(hint.textContent!.trim()).toBe('Already attuned to 3 items.');

    attune.click();
    fixture.detectChanges();
    expect(chosen).toEqual([]);
    expect(panel()).not.toBeNull();
  });

  it('Escape closes it and returns focus to the button, without choosing anything', async () => {
    open();
    await fixture.whenStable();
    key(items()[0], 'Escape');
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(chosen).toEqual([]);
  });

  it('Escape on the button closes a menu opened with the pointer', () => {
    open();
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('ArrowDown on the button opens at the first item, ArrowUp at the last', async () => {
    key(trigger(), 'ArrowDown');
    await fixture.whenStable();
    expect(document.activeElement).toBe(items()[0]);
    key(items()[0], 'Escape');

    key(trigger(), 'ArrowUp');
    await fixture.whenStable();
    expect(document.activeElement).toBe(items()[2]);
  });

  it('the arrow keys, Home and End move between items, wrapping round', async () => {
    open();
    await fixture.whenStable();
    const [give, attune, drop] = items();
    key(give, 'ArrowDown');
    expect(document.activeElement).toBe(attune);
    key(attune, 'ArrowDown');
    expect(document.activeElement).toBe(drop);
    key(drop, 'ArrowDown');
    expect(document.activeElement).toBe(give);
    key(give, 'ArrowUp');
    expect(document.activeElement).toBe(drop);
    key(drop, 'Home');
    expect(document.activeElement).toBe(give);
    key(give, 'End');
    expect(document.activeElement).toBe(drop);
  });

  it('a click anywhere else closes it; a click inside does not', () => {
    open();
    panel()!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).not.toBeNull();

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('Tab lets focus move on and closes the menu behind it', () => {
    open();
    key(items()[0], 'Tab');
    expect(panel()).toBeNull();
  });

  describe('near the foot of the screen', () => {
    const place = (top: number) => {
      el().style.cssText = `position: fixed; right: 0; top: ${top}px;`;
    };

    it('opens below the button when there is room', async () => {
      place(100);
      open();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(panel()!.classList).not.toContain('up');
    });

    it('opens above the button when the panel would run off the foot', async () => {
      place(window.innerHeight - 60);
      open();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(panel()!.classList).toContain('up');
    });
  });
});
