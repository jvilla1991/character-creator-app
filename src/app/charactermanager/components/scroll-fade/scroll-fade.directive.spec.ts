import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScrollFadeDirective, revealDelta, scrollEdges } from './scroll-fade.directive';

describe('scrollEdges', () => {
  it('reports no edge when everything fits', () => {
    expect(scrollEdges(0, 600, 600)).toEqual({ start: false, end: false });
    expect(scrollEdges(0, 600, 400)).toEqual({ start: false, end: false });
  });

  it('treats a one-pixel overflow as fitting', () => {
    expect(scrollEdges(0, 600, 601)).toEqual({ start: false, end: false });
  });

  it('reports only the end edge at the start of the scroll', () => {
    expect(scrollEdges(0, 500, 744)).toEqual({ start: false, end: true });
  });

  it('reports both edges in the middle', () => {
    expect(scrollEdges(100, 500, 744)).toEqual({ start: true, end: true });
  });

  it('reports only the start edge at the end of the scroll', () => {
    expect(scrollEdges(244, 500, 744)).toEqual({ start: true, end: false });
  });

  it('counts a fraction short of either end as being there', () => {
    expect(scrollEdges(0.6, 500, 744)).toEqual({ start: false, end: true });
    expect(scrollEdges(243.4, 500, 744)).toEqual({ start: true, end: false });
  });
});

describe('revealDelta', () => {
  it('leaves an item that is clear of both edges where it is', () => {
    expect(revealDelta(100, 200, 0, 500, 32)).toBe(0);
  });

  it('scrolls forward far enough to clear the end edge and its margin', () => {
    expect(revealDelta(420, 520, 0, 500, 32)).toBe(52);
  });

  it('scrolls back far enough to clear the start edge and its margin', () => {
    expect(revealDelta(-40, 60, 0, 500, 32)).toBe(-72);
  });

  it('moves an item that is on screen but inside the margin', () => {
    expect(revealDelta(380, 480, 0, 500, 32)).toBe(12);
    expect(revealDelta(10, 110, 0, 500, 32)).toBe(-22);
  });
});

@Component({
  imports: [ScrollFadeDirective],
  template: `
    <div class="strip" appScrollFade style="display: flex; width: 200px; overflow-x: auto;">
      @for (label of labels; track label) {
        <button type="button" style="flex: none; width: 100px;">{{ label }}</button>
      }
    </div>
    <div class="list" appScrollFade="y" style="height: 100px; overflow-y: auto;">
      <div style="height: 300px;"><button type="button">Row</button></div>
    </div>
  `,
})
class HostComponent {
  labels = ['One', 'Two', 'Three', 'Four'];
}

describe('ScrollFadeDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let strip: HTMLElement;
  let list: HTMLElement;
  let directive: ScrollFadeDirective;

  const classes = (el: HTMLElement) => ({
    start: el.classList.contains('fade-start'),
    end: el.classList.contains('fade-end'),
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    strip = fixture.nativeElement.querySelector('.strip');
    list = fixture.nativeElement.querySelector('.list');
    directive = fixture.debugElement.children[0].injector.get(ScrollFadeDirective);
    directive.measure();
  });

  it('marks the host so the global styles apply', () => {
    expect(strip.classList.contains('scroll-fade')).toBe(true);
    expect(strip.classList.contains('scroll-fade-y')).toBe(false);
  });

  it('fades only the end of a strip that has not been scrolled', () => {
    expect(classes(strip)).toEqual({ start: false, end: true });
  });

  it('fades both edges mid-way and only the start at the end', () => {
    strip.scrollLeft = 100;
    directive.measure();
    expect(classes(strip)).toEqual({ start: true, end: true });

    strip.scrollLeft = 200;
    directive.measure();
    expect(classes(strip)).toEqual({ start: true, end: false });
  });

  it('fades nothing once the content fits', () => {
    fixture.componentInstance.labels = ['One', 'Two'];
    fixture.detectChanges();
    directive.measure();
    expect(classes(strip)).toEqual({ start: false, end: false });
  });

  it('brings a cut-off item into view when it is clicked', () => {
    const third = strip.querySelectorAll('button')[2];
    third.click();
    // 200px wide, the third item ends at 300: 100 hidden, plus the 32px margin.
    expect(strip.scrollLeft).toBe(132);
  });

  it('brings a cut-off item into view when focus reaches it', () => {
    const last = strip.querySelectorAll('button')[3];
    last.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(strip.scrollLeft).toBe(200);
  });

  it('does not move the strip for an item already in view', () => {
    strip.querySelectorAll('button')[0].click();
    expect(strip.scrollLeft).toBe(0);
  });

  it('measures a list on the vertical axis and leaves clicks alone', () => {
    const vertical = fixture.debugElement.children[1].injector.get(ScrollFadeDirective);
    vertical.measure();
    expect(list.classList.contains('scroll-fade-y')).toBe(true);
    expect(classes(list)).toEqual({ start: false, end: true });

    list.scrollTop = 200;
    vertical.measure();
    expect(classes(list)).toEqual({ start: true, end: false });

    list.querySelector('button')!.click();
    expect(list.scrollTop).toBe(200);
  });
});
