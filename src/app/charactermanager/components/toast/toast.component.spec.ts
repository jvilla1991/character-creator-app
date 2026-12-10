import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastComponent } from './toast.component';
import { MAX_VISIBLE_TOASTS, NotificationService } from '../../services/notification.service';

describe('ToastComponent', () => {
  let fixture: ComponentFixture<ToastComponent>;
  let notifications: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ToastComponent] });
    notifications = TestBed.inject(NotificationService);
    spyOn(console, 'error');
    fixture = TestBed.createComponent(ToastComponent);
    fixture.detectChanges();
  });

  afterEach(() => notifications.dismiss());

  const el = (): HTMLElement => fixture.nativeElement;
  const toasts = (): HTMLElement[] => Array.from(el().querySelectorAll<HTMLElement>('.toast'));

  it('keeps empty live regions in the page before any message', () => {
    const status = el().querySelector('[role="status"]')!;
    const alert = el().querySelector('[role="alert"]')!;
    expect(status.textContent!.trim()).toBe('');
    expect(alert.textContent!.trim()).toBe('');
    expect(toasts().length).toBe(0);
  });

  it('speaks a confirmation through the polite region, which holds no button', () => {
    const status = el().querySelector('[role="status"]')!;
    notifications.notify('The DM ended the session.');
    fixture.detectChanges();

    expect(el().querySelector('[role="status"]')).toBe(status);
    expect(status.textContent!.trim()).toBe('The DM ended the session.');
    expect(status.querySelector('button')).toBeNull();
    expect(el().querySelector('[role="alert"]')!.textContent!.trim()).toBe('');
  });

  it('speaks a failure through the assertive region', () => {
    notifications.error('Could not save the notes. Try again.');
    fixture.detectChanges();

    expect(el().querySelector('[role="alert"]')!.textContent!.trim()).toBe('Could not save the notes. Try again.');
    expect(el().querySelector('[role="status"]')!.textContent!.trim()).toBe('');
  });

  it('gives a failure its own look and a worded Dismiss button', () => {
    notifications.notify('Saved.');
    notifications.error('Could not save.');
    fixture.detectChanges();

    const [info, failure] = toasts();
    expect(info.classList).not.toContain('is-error');
    expect(failure.classList).toContain('is-error');
    expect(failure.querySelector('button')!.textContent!.trim()).toBe('Dismiss');
    // The two marks are different shapes, so the difference is not colour alone.
    expect(info.querySelector('circle')).not.toBeNull();
    expect(failure.querySelector('circle')).toBeNull();
  });

  it('a tap on a failure does not dismiss it; its button does', () => {
    notifications.error('Could not save.');
    fixture.detectChanges();

    toasts()[0].click();
    fixture.detectChanges();
    expect(toasts().length).toBe(1);

    toasts()[0].querySelector('button')!.click();
    fixture.detectChanges();
    expect(toasts().length).toBe(0);
  });

  it('a confirmation can be dismissed from the keyboard with a labelled button', () => {
    notifications.notify('Saved.');
    fixture.detectChanges();

    const button: HTMLButtonElement = el().querySelector('.toast button')!;
    expect(button.getAttribute('aria-label')).toBe('Dismiss notification');
    button.click();
    fixture.detectChanges();

    expect(toasts().length).toBe(0);
  });

  it('shows the waiting count and Dismiss all once the stack is full', () => {
    for (let i = 1; i <= MAX_VISIBLE_TOASTS + 2; i++) notifications.error(`Failure ${i}`);
    fixture.detectChanges();

    expect(toasts().length).toBe(MAX_VISIBLE_TOASTS);
    const more: HTMLElement = el().querySelector('.toast-more')!;
    expect(more.textContent).toContain('2 more waiting');

    more.querySelector('button')!.click();
    fixture.detectChanges();
    expect(toasts().length).toBe(0);
    expect(el().querySelector('.toast-more')).toBeNull();
  });
});
