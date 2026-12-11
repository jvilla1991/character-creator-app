import { Directive, ElementRef, OnDestroy, afterNextRender, inject, input } from '@angular/core';

/** Which ends of a scroll box still have content beyond them. */
export interface ScrollEdges {
  start: boolean;
  end: boolean;
}

/**
 * Whether a scroll box has more before its start edge and past its end edge.
 * `position` is scrollLeft / scrollTop, `viewSize` the visible length and
 * `contentSize` the full length. A box scrolled to within 1px of an end counts
 * as being at it: a zoomed browser reports fractions and never quite arrives.
 */
export function scrollEdges(position: number, viewSize: number, contentSize: number): ScrollEdges {
  const max = contentSize - viewSize;
  if (max <= 1) return { start: false, end: false };
  return { start: position > 1, end: position < max - 1 };
}

/**
 * How far to scroll so an item is fully on screen with `margin` to spare, so
 * the item after it shows too. 0 when it already is. Positions are measured
 * along the scroll axis, from the same origin.
 */
export function revealDelta(
  itemStart: number, itemEnd: number, viewStart: number, viewEnd: number, margin: number,
): number {
  if (itemStart < viewStart + margin) return itemStart - viewStart - margin;
  if (itemEnd > viewEnd - margin) return itemEnd - viewEnd + margin;
  return 0;
}

/** Matches the fade's length in styles.css (.scroll-fade). */
const REVEAL_MARGIN = 32;

/**
 * The cue that a strip or list scrolls: its edge fades out wherever there is
 * more beyond it, and stops fading at the end. The styles are the global
 * `.scroll-fade` rules in styles.css; this directive only says which edges.
 *
 * `appScrollFade` (or `="x"`) is a sideways strip, such as the sheet's tab
 * row. Its scrollbar is hidden, so a click on an item that is cut off by the
 * edge also brings it fully into view, with the next one showing: that is the
 * mouse's way along the strip. Moving focus onto an item with Tab does the
 * same (left to itself, a browser leaves a half-shown item where it is).
 * `appScrollFade="y"` is a list that scrolls up and down, such as the roster;
 * it keeps its scrollbar.
 *
 * The classes are set on the element directly, not through bindings: they
 * follow scrolling and resizing, which no change detection run announces.
 */
@Directive({
  selector: '[appScrollFade]',
  host: {
    class: 'scroll-fade',
    '(scroll)': 'measure()',
    '(click)': 'reveal($event)',
    '(focusin)': 'reveal($event)',
  },
})
export class ScrollFadeDirective implements OnDestroy {
  readonly axis = input('x', {
    alias: 'appScrollFade',
    transform: (value: string): 'x' | 'y' => (value === 'y' ? 'y' : 'x'),
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private resize: ResizeObserver | null = null;
  private mutation: MutationObserver | null = null;

  constructor() {
    afterNextRender(() => {
      // The box changes size with the window; its content changes length when
      // rows or tabs come and go. Neither fires a scroll event.
      this.resize = new ResizeObserver(() => this.measure());
      this.resize.observe(this.host);
      this.mutation = new MutationObserver(() => this.measure());
      this.mutation.observe(this.host, { childList: true, subtree: true });
      this.measure();
    });
  }

  measure(): void {
    const el = this.host;
    const vertical = this.axis() === 'y';
    el.classList.toggle('scroll-fade-y', vertical);
    const edges = vertical
      ? scrollEdges(el.scrollTop, el.clientHeight, el.scrollHeight)
      : scrollEdges(el.scrollLeft, el.clientWidth, el.scrollWidth);
    el.classList.toggle('fade-start', edges.start);
    el.classList.toggle('fade-end', edges.end);
  }

  reveal(event: Event): void {
    if (this.axis() === 'y') return;
    let item = event.target as HTMLElement | null;
    while (item && item.parentElement !== this.host) item = item.parentElement;
    if (!item) return;
    const view = this.host.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const delta = revealDelta(box.left, box.right, view.left, view.right, REVEAL_MARGIN);
    if (delta !== 0) this.host.scrollBy({ left: delta });
  }

  ngOnDestroy(): void {
    this.resize?.disconnect();
    this.mutation?.disconnect();
  }
}
