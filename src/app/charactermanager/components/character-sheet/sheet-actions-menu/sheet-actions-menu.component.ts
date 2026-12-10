import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ActionMenuComponent, ActionMenuItem } from '../../action-menu/action-menu.component';

/** What a menu item asks the sheet to do. */
export type SheetMenuAction = 'portrait' | 'rename' | 'toggleGrant' | 'levelUp' | 'delete';

const ICONS = {
  portrait: 'M2 5.5A1.5 1.5 0 013.5 4h1.2l1-1.5h4.6l1 1.5h1.2A1.5 1.5 0 0114 5.5v6a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 012 11.5z'
    + 'M5.6 8.5a2.4 2.4 0 104.8 0a2.4 2.4 0 10-4.8 0',
  rename: 'M3 13l.6-2.8L11 2.8a1.2 1.2 0 011.7 0l.5.5a1.2 1.2 0 010 1.7L5.8 12.4z',
  grant: 'M8 3v10M3 8h10',
  revoke: 'M3 8h10',
  levelUp: 'M8 13V3M8 3L4 7M8 3l4 4M3 14h10',
  delete: 'M3 4h10M6 4V2.5A.5.5 0 016.5 2h3a.5.5 0 01.5.5V4M4.5 4l.7 9a1 1 0 001 .9h3.6a1 1 0 001-.9l.7-9',
};

/**
 * The character sheet header's "More actions" menu: the things done to a
 * character rather than with it (portrait, rename, the DM's level-up grant,
 * delete). This decides which lines a viewer gets; the menu itself, with its
 * keyboard and focus behaviour, is the shared {@link ActionMenuComponent}.
 *
 * It only reports the choice (`chosen`); the sheet does the work.
 */
@Component({
  selector: 'app-sheet-actions-menu',
  templateUrl: './sheet-actions-menu.component.html',
  styleUrls: ['./sheet-actions-menu.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ActionMenuComponent],
  host: { class: 'sheet-menu' },
})
export class SheetActionsMenuComponent {
  /** The character has a saved portrait: "Change portrait" rather than "Upload portrait". */
  readonly hasPortrait = input(false);
  /** A DM cross-viewing the sheet: reveals the level-up grant (and, below, Level up)
   *  and drops Delete character, which only the character's owner may do. */
  readonly dm = input(false);
  /** The DM has granted a level-up that is not spent yet: the grant item revokes it. */
  readonly granted = input(false);
  /** Offer "Level up" here: a DM, while the header shows no Level Up button. */
  readonly levelUpItem = input(false);

  readonly chosen = output<SheetMenuAction>();

  readonly items = computed<ActionMenuItem[]>(() => {
    const items: ActionMenuItem[] = [
      { id: 'portrait', label: this.hasPortrait() ? 'Change portrait' : 'Upload portrait', icon: ICONS.portrait },
      { id: 'rename', label: 'Rename character', icon: ICONS.rename },
    ];
    if (this.dm()) {
      items.push(this.granted()
        ? { id: 'toggleGrant', label: 'Revoke level-up', icon: ICONS.revoke }
        : { id: 'toggleGrant', label: 'Grant level-up', icon: ICONS.grant });
      if (this.levelUpItem()) items.push({ id: 'levelUp', label: 'Level up', icon: ICONS.levelUp });
    } else {
      // Only the owner may delete a character (the server refuses the DM), so a
      // DM cross-viewing a member gets neither the item nor its divider.
      items.push({ id: 'delete', label: 'Delete character', icon: ICONS.delete, danger: true });
    }
    return items;
  });

  onChosen(id: string): void {
    this.chosen.emit(id as SheetMenuAction);
  }
}
