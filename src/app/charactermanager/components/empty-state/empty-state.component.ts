import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';

/**
 * The page-level empty state: what the main column shows when there is nothing
 * in it yet ("No Character Selected", "No Campaign Chosen"), or nothing to
 * show for a moment (the session screen while it connects).
 *
 * One layout for all of them: the sigil, a title, one line that says what is
 * true and what to do next, and the next step as buttons.
 *
 *     <app-empty-state heading="No Campaign Chosen">
 *       Choose a campaign from the list on the left.
 *       <button emptyAction type="button" class="btn primary">New Campaign</button>
 *     </app-empty-state>
 *
 * Whatever is not marked `emptyAction` is the line; every `emptyAction` goes
 * in the button row, in the order given. A state with no next step simply has
 * no buttons. `[sigil]="false"` drops the sigil for a state that is only
 * passing through.
 *
 * Inside a panel, a list or a dialog, do not use this: one `.panel-empty` line
 * (styles.css) is the pattern there. See DESIGN.md, Empty states.
 *
 * The styles are not scoped (ViewEncapsulation.None) so they reach the
 * projected buttons; every selector starts with `app-empty-state`, so nothing
 * leaks out. There is deliberately no bare global `.empty` class any more: a
 * component that named a state class `empty` used to inherit this layout.
 */
@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.component.html',
  styleUrls: ['./empty-state.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  /** The title, in title case: "No Character Selected". */
  readonly heading = input.required<string>();
  /** The arcane sigil above the title. Off for a passing state. */
  readonly sigil = input(true);
}
