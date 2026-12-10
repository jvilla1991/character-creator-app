import { Injectable, computed, signal } from '@angular/core';

/** A confirmation ("Bought a rope for 1 gp.") or a failure ("Could not save the notes. Try again."). */
export type ToastKind = 'info' | 'error';

export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly message: string;
}

/** How many toasts are on screen at once; the rest wait their turn. */
export const MAX_VISIBLE_TOASTS = 3;

/**
 * App-wide channel for themed toasts, rendered by ToastComponent at the app
 * shell so a toast survives the view it was raised from closing (e.g. a session
 * ending and routing the player back to their sheet).
 *
 * Messages queue: a new one never replaces the one before it. Up to
 * `MAX_VISIBLE_TOASTS` show at once, oldest first, and the rest wait.
 *
 * - A confirmation (`notify`) clears itself after its duration, counted from
 *   the moment it reaches the screen.
 * - A failure (`error`) stays until the reader dismisses it: it reports
 *   something that did not happen, and the screen may be showing a value the
 *   server never took.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly queue = signal<readonly Toast[]>([]);
  private readonly durations = new Map<number, number>();
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 1;

  /** The toasts on screen, oldest first. */
  readonly toasts = computed(() => this.queue().slice(0, MAX_VISIBLE_TOASTS));
  /** How many more are waiting for room. */
  readonly waiting = computed(() => Math.max(0, this.queue().length - MAX_VISIBLE_TOASTS));

  private readonly spoken = signal<{ info: Toast | null; error: Toast | null }>({ info: null, error: null });
  /** The newest confirmation still on the list, for the polite live region. */
  readonly politeMessage = computed(() => this.spoken().info?.message ?? '');
  /** The newest failure still on the list, for the assertive live region. */
  readonly assertiveMessage = computed(() => this.spoken().error?.message ?? '');

  /** Confirm something that happened. Clears itself after `durationMs` on screen. */
  notify(message: string, durationMs = 4000): void {
    this.push('info', message, durationMs);
  }

  /**
   * Report a request that failed, so it never fails silently. Shows the
   * server's own message when it sent one for a request it refused (4xx —
   * e.g. "Unknown catalog keys: …"), otherwise `fallback`, which should name
   * what did not happen and how to recover ("Could not save the notes. Try
   * again."). Server errors, timeouts and offline (status 0) get `fallback`:
   * their bodies are not written for players. The error is still logged for
   * debugging. A failure stays on screen until it is dismissed.
   */
  error(fallback: string, err?: unknown): void {
    console.error(fallback, err);
    this.push('error', serverMessage(err) ?? fallback, null);
  }

  /** Dismiss one toast by id, or every toast when no id is given. */
  dismiss(id?: number): void {
    const leaving = this.queue().filter(t => id === undefined || t.id === id);
    if (!leaving.length) return;
    for (const toast of leaving) {
      const timer = this.timers.get(toast.id);
      if (timer) clearTimeout(timer);
      this.timers.delete(toast.id);
      this.durations.delete(toast.id);
    }
    const gone = new Set(leaving.map(t => t.id));
    this.queue.update(list => list.filter(t => !gone.has(t.id)));
    // A region that empties is not read out; one that swapped to an older
    // message would be, so the spoken message is cleared and never replaced.
    this.spoken.update(s => ({
      info: s.info && gone.has(s.info.id) ? null : s.info,
      error: s.error && gone.has(s.error.id) ? null : s.error,
    }));
    this.startTimers();
  }

  private push(kind: ToastKind, message: string, durationMs: number | null): void {
    // The same message again (a poll that keeps failing, a double tap) is the
    // same toast: it is not stacked. A repeated confirmation gets a fresh timer.
    const twin = this.queue().find(t => t.kind === kind && t.message === message);
    if (twin) {
      const timer = this.timers.get(twin.id);
      if (timer && durationMs !== null) {
        clearTimeout(timer);
        this.timers.delete(twin.id);
        this.durations.set(twin.id, durationMs);
        this.startTimers();
      }
      return;
    }
    const toast: Toast = { id: this.nextId++, kind, message };
    if (durationMs !== null) this.durations.set(toast.id, durationMs);
    this.queue.update(list => [...list, toast]);
    this.spoken.update(s => ({ ...s, [kind]: toast }));
    this.startTimers();
  }

  /** Start the clock of every confirmation that has reached the screen. */
  private startTimers(): void {
    for (const toast of this.toasts()) {
      const duration = this.durations.get(toast.id);
      if (duration === undefined || this.timers.has(toast.id)) continue;
      this.timers.set(toast.id, setTimeout(() => this.dismiss(toast.id), duration));
    }
  }
}

/** The message a 4xx response carries in its body, if any. */
function serverMessage(err: unknown): string | null {
  const e = err as { status?: number; error?: { message?: unknown } } | null | undefined;
  const status = e?.status ?? 0;
  const message = e?.error?.message;
  return status >= 400 && status < 500 && typeof message === 'string' && message.trim()
    ? message.trim()
    : null;
}
