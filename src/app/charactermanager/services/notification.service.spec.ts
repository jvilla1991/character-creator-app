import { fakeAsync, tick } from '@angular/core/testing';
import { MAX_VISIBLE_TOASTS, NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  const messages = (): string[] => service.toasts().map(t => t.message);

  beforeEach(() => {
    service = new NotificationService();
    spyOn(console, 'error');
  });

  it('error shows the fallback and logs the error', () => {
    const err = new Error('boom');
    service.error('Could not save the notes. Try again.', err);
    expect(messages()).toEqual(['Could not save the notes. Try again.']);
    expect(service.toasts()[0].kind).toBe('error');
    expect(console.error).toHaveBeenCalledWith('Could not save the notes. Try again.', err);
  });

  it('error prefers the message a 4xx response carries', () => {
    service.error('Could not import.', { status: 400, error: { message: 'Unknown catalog keys: vorpal' } });
    expect(messages()).toEqual(['Unknown catalog keys: vorpal']);
  });

  it('error keeps the fallback for server errors and offline', () => {
    service.error('Could not save.', { status: 500, error: { message: 'NullPointerException' } });
    service.error('Could not save again.', { status: 0, error: { message: 'whatever' } });
    expect(messages()).toEqual(['Could not save.', 'Could not save again.']);
  });

  it('error ignores a blank server message', () => {
    service.error('Could not save.', { status: 409, error: { message: '  ' } });
    expect(messages()).toEqual(['Could not save.']);
  });

  it('a confirmation clears itself after its duration', fakeAsync(() => {
    service.notify('Saved.');
    tick(3999);
    expect(messages()).toEqual(['Saved.']);
    tick(1);
    expect(messages()).toEqual([]);
  }));

  it('a failure stays until it is dismissed', fakeAsync(() => {
    service.error('Could not save.');
    tick(60_000);
    expect(messages()).toEqual(['Could not save.']);
    service.dismiss(service.toasts()[0].id);
    expect(messages()).toEqual([]);
  }));

  it('a new message does not replace the one before it', fakeAsync(() => {
    service.error('Could not set the initiative. Try again.');
    service.notify('Loaded the encounter.');
    expect(messages()).toEqual(['Could not set the initiative. Try again.', 'Loaded the encounter.']);
    tick(4000);
    expect(messages()).toEqual(['Could not set the initiative. Try again.']);
  }));

  it('does not stack the same message twice', fakeAsync(() => {
    service.error('Could not reach the session. Try again.');
    service.error('Could not reach the session. Try again.');
    expect(messages()).toEqual(['Could not reach the session. Try again.']);

    service.notify('Saved.');
    tick(3000);
    service.notify('Saved.');
    tick(3000);
    expect(messages()).toContain('Saved.'); // the repeat restarted its clock
    tick(1000);
    expect(messages()).not.toContain('Saved.');
  }));

  it('shows a few at once and keeps the rest waiting, clock stopped', fakeAsync(() => {
    for (let i = 1; i <= MAX_VISIBLE_TOASTS; i++) service.error(`Failure ${i}`);
    service.notify('Saved.');
    expect(service.toasts().length).toBe(MAX_VISIBLE_TOASTS);
    expect(service.waiting()).toBe(1);

    tick(10_000);
    expect(service.waiting()).toBe(1); // it has not been on screen yet

    service.dismiss(service.toasts()[0].id);
    expect(service.waiting()).toBe(0);
    expect(messages()).toContain('Saved.');
    tick(4000);
    expect(messages()).not.toContain('Saved.');
  }));

  it('dismiss with no id clears everything, waiting ones included', fakeAsync(() => {
    for (let i = 1; i <= MAX_VISIBLE_TOASTS + 2; i++) service.error(`Failure ${i}`);
    service.dismiss();
    expect(messages()).toEqual([]);
    expect(service.waiting()).toBe(0);
  }));

  it('speaks a confirmation politely and a failure assertively', fakeAsync(() => {
    service.notify('Saved.');
    expect(service.politeMessage()).toBe('Saved.');
    expect(service.assertiveMessage()).toBe('');

    service.error('Could not save.');
    expect(service.assertiveMessage()).toBe('Could not save.');
    expect(service.politeMessage()).toBe('Saved.');

    tick(4000);
    expect(service.politeMessage()).toBe('');
  }));

  it('never swaps a spoken message for an older one', () => {
    service.error('First failure.');
    service.error('Second failure.');
    expect(service.assertiveMessage()).toBe('Second failure.');
    service.dismiss(service.toasts()[1].id);
    expect(service.assertiveMessage()).toBe(''); // not "First failure." again
  });
});
