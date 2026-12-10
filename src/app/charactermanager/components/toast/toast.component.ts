import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NotificationService } from '../../services/notification.service';

/**
 * App-shell toasts. Renders the NotificationService's on-screen toasts as a
 * small stack, oldest first. Lives at the shell level so a toast persists when
 * the view that raised it closes.
 *
 * A failure is told apart from a confirmation three ways, so colour is never
 * the only cue: its hairline is crimson, its mark is a warning triangle, and
 * it carries a "Dismiss" button, because it stays until someone presses it.
 */
@Component({
    selector: 'app-toast',
    templateUrl: './toast.component.html',
    styleUrls: ['./toast.component.scss'],
    // The live regions are always-rendered elements in the template (not the
    // toasts themselves), so the dismiss buttons can sit in the toasts without
    // being read out as part of every message.
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  private readonly notifications = inject(NotificationService);

  protected readonly toasts = this.notifications.toasts;
  protected readonly waiting = this.notifications.waiting;
  protected readonly politeMessage = this.notifications.politeMessage;
  protected readonly assertiveMessage = this.notifications.assertiveMessage;

  /** "Dismiss all" earns its row once something is waiting or two failures are up. */
  protected readonly showDismissAll = computed(() =>
    this.waiting() > 0 || this.toasts().filter(t => t.kind === 'error').length > 1);

  dismiss(id: number): void {
    this.notifications.dismiss(id);
  }

  dismissAll(): void {
    this.notifications.dismiss();
  }
}
