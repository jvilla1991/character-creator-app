import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmptyStateComponent } from './empty-state.component';

@Component({
  imports: [EmptyStateComponent],
  template: `
    <app-empty-state heading="No Campaign Chosen" [sigil]="sigil">
      Choose a campaign from the list.
      @if (failed) {
        <button emptyAction type="button" class="btn">Try again</button>
      }
      @if (canCreate) {
        <button emptyAction type="button" class="btn primary">New Campaign</button>
      }
    </app-empty-state>
  `,
})
class HostComponent {
  sigil = true;
  failed = false;
  canCreate = true;
}

describe('EmptyStateComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const host = (): HTMLElement => fixture.nativeElement.querySelector('app-empty-state');
  const actions = (): HTMLElement => host().querySelector('.empty-actions')!;
  const labels = (): string[] =>
    Array.from(actions().querySelectorAll('button')).map(b => b.textContent!.trim());

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('shows the title as the page heading', () => {
    const title = host().querySelector('.empty-title')!;
    expect(title.textContent).toBe('No Campaign Chosen');
    expect(title.getAttribute('role')).toBe('heading');
    expect(title.getAttribute('aria-level')).toBe('1');
  });

  it('puts the projected sentence in the line and keeps buttons out of it', () => {
    const line = host().querySelector('.empty-sub')!;
    expect(line.textContent!.trim()).toBe('Choose a campaign from the list.');
    expect(line.querySelector('button')).toBeNull();
  });

  it('puts every emptyAction in the button row, in the order given', () => {
    expect(labels()).toEqual(['New Campaign']);

    fixture.componentInstance.failed = true;
    fixture.detectChanges();
    expect(labels()).toEqual(['Try again', 'New Campaign']);
  });

  it('leaves the button row empty, and so hidden, when there is no next step', () => {
    fixture.componentInstance.canCreate = false;
    fixture.detectChanges();
    expect(actions().querySelector('button')).toBeNull();
    expect(actions().matches(':empty')).toBe(true);
    expect(getComputedStyle(actions()).display).toBe('none');
  });

  it('draws the sigil as decoration, and drops it when asked', () => {
    const sigil = host().querySelector('svg.empty-sigil')!;
    expect(sigil.getAttribute('aria-hidden')).toBe('true');

    fixture.componentInstance.sigil = false;
    fixture.detectChanges();
    expect(host().querySelector('.empty-sigil')).toBeNull();
  });

  it('keeps a primary button at its own width', () => {
    const primary = actions().querySelector<HTMLElement>('.btn.primary')!;
    expect(getComputedStyle(primary).flexGrow).toBe('0');
  });
});
