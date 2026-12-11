import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PCService } from '../../../services/pc.service';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';

/**
 * The player's page when no character is open: the shared page-level empty
 * state, with the line and the buttons that fit what is true (the roster
 * failed to load, has characters to pick from, or is empty).
 */
@Component({
    selector: 'app-no-character',
    templateUrl: './no-character.component.html',
    imports: [EmptyStateComponent],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NoCharacterComponent {
  readonly forgeHero = output<void>();

  private readonly pcService = inject(PCService);
  private readonly pcs = toSignal(this.pcService.pcs$, { initialValue: [] });
  /** Whether there is anything to pick: decides between "pick one" and
   *  "you have none yet". */
  readonly hasCharacters = computed(() => this.pcs().length > 0);
  readonly loadFailed = this.pcService.loadFailed;

  retry(): void {
    this.pcService.refreshPCs();
  }
}
