import {
  ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, afterNextRender, inject, input, output,
  signal, viewChild, viewChildren, Injector,
} from '@angular/core';

/** One line of a menu. */
export interface ActionMenuItem {
  /** What `chosen` reports. */
  id: string;
  label: string;
  /** Path data for a 16px stroke icon (one `d`, as many sub-paths as it needs). */
  icon?: string;
  /** Destructive: crimson, and a divider above the first one. Put these last. */
  danger?: boolean;
  /** Off for now. It stays in the list and can be reached, but choosing it does nothing. */
  disabled?: boolean;
  /** A second line under the label, for why an item is off. */
  hint?: string;
}

let nextId = 0;

/** Room kept clear of the phone's top bar and of the tab bar and dice button at the foot. */
const EDGE_CLEARANCE = 72;

/**
 * The app's one menu: a `.btn.icon` menu button with a small panel anchored
 * under its right edge (DESIGN.md, Menus). The host supplies the lines and does
 * the work; this only reports the choice.
 *
 * - A click toggles it; a click outside, Escape, Tab or choosing an item closes it.
 * - Opening puts focus on the first item; the arrow keys, Home and End move
 *   between items. Escape and choosing an item return focus to the button, so a
 *   dialog an item opens hands focus back to something still on the page.
 * - Near the foot of the screen the panel opens upward instead, so the last
 *   rows of a list do not open their menu under the tab bar.
 */
@Component({
  selector: 'app-action-menu',
  templateUrl: './action-menu.component.html',
  styleUrls: ['./action-menu.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerdown)': 'onDocumentPointer($event)',
  },
})
export class ActionMenuComponent {
  /** The button's and the menu's spoken name, e.g. "More actions for Longsword". */
  readonly label = input('More actions');
  readonly items = input<readonly ActionMenuItem[]>([]);

  readonly chosen = output<string>();

  readonly open = signal(false);
  /** The panel sits above the button rather than below it. */
  readonly up = signal(false);
  readonly menuId = `action-menu-${++nextId}`;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly itemEls = viewChildren<ElementRef<HTMLButtonElement>>('item');

  /** A divider goes above the first destructive item, unless it leads the list. */
  dividerBefore(index: number): boolean {
    const items = this.items();
    return index > 0 && !!items[index].danger && !items[index - 1].danger;
  }

  toggle(): void {
    if (this.open()) this.close(false);
    else this.show();
  }

  /** Open from the keyboard on the button (ArrowDown / ArrowUp), as menu buttons do. */
  onTriggerKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.show(event.key === 'ArrowUp' ? 'last' : 'first');
  }

  /** Escape on the button itself (the menu was opened with the pointer and focus stayed put). */
  onTriggerEscape(event: Event): void {
    if (!this.open()) return;
    event.stopPropagation();
    this.close(true);
  }

  choose(item: ActionMenuItem): void {
    if (item.disabled) return;
    this.close(true);
    this.chosen.emit(item.id);
  }

  onMenuKey(event: KeyboardEvent): void {
    const items = this.itemEls().map(i => i.nativeElement);
    const at = items.indexOf(this.doc.activeElement as HTMLButtonElement);
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation(); // never also close a dialog underneath
        this.close(true);
        return;
      case 'Tab':
        // Let focus move on; the menu just goes away behind it.
        this.close(false);
        return;
      case 'ArrowDown':
        event.preventDefault();
        items[(at + 1) % items.length]?.focus();
        return;
      case 'ArrowUp':
        event.preventDefault();
        items[(at - 1 + items.length) % items.length]?.focus();
        return;
      case 'Home':
        event.preventDefault();
        items[0]?.focus();
        return;
      case 'End':
        event.preventDefault();
        items[items.length - 1]?.focus();
        return;
    }
  }

  onDocumentPointer(event: Event): void {
    if (!this.open()) return;
    if (event.target instanceof Node && this.host.nativeElement.contains(event.target)) return;
    this.close(false);
  }

  private show(focus: 'first' | 'last' = 'first'): void {
    this.up.set(false);
    this.open.set(true);
    afterNextRender(() => {
      this.place();
      const items = this.itemEls();
      (focus === 'first' ? items[0] : items[items.length - 1])?.nativeElement.focus();
    }, { injector: this.injector });
  }

  /** Open upward when the panel does not fit below the button and fits better above it. */
  private place(): void {
    const panel = this.panel()?.nativeElement;
    const view = this.doc.defaultView;
    if (!panel || !view) return;
    const button = this.trigger().nativeElement.getBoundingClientRect();
    const below = view.innerHeight - button.bottom - EDGE_CLEARANCE;
    const above = button.top - EDGE_CLEARANCE;
    this.up.set(panel.offsetHeight > below && above > below);
  }

  private close(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    if (refocus) this.trigger().nativeElement.focus();
  }
}
