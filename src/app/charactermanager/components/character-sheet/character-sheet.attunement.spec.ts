import { Subject, of, throwError } from 'rxjs';
import { TestBed } from '@angular/core/testing';

import { CharacterSheetComponent } from './character-sheet.component';
import { PCService } from '../../services/pc.service';
import { GrantService } from '../../services/grant.service';
import { SessionService } from '../../services/session.service';
import { FollowerService } from '../../services/follower.service';
import { UiStateService } from '../../services/ui-state.service';
import { NotificationService } from '../../services/notification.service';
import { PC, PcItem } from '../../models/pc';

/**
 * Attunement on the sheet: who may change it (the owner and the DM) and what a
 * change does (its own endpoint, never a sheet save; a refusal is shown with
 * the server's own words).
 */
describe('CharacterSheetComponent (attunement)', () => {
  const staff: PcItem = { name: 'Staff', category: 'weapon', qty: 1, rarity: 'RARE', requiresAttunement: true };
  const ATTUNED: PcItem[] = [{ ...staff, attuned: true }];

  let component: CharacterSheetComponent;
  let pcService: jasmine.SpyObj<PCService>;
  let notifyError: jasmine.Spy;

  const wizard = (overrides: Partial<PC> = {}): PC =>
    ({ id: 7, name: 'Vex', clazz: 'Wizard', level: 5, playerName: 'Sam', campaignId: 3, inventory: [staff], ...overrides } as PC);
  /** The viewer is the character's owner, on their own interactive sheet. */
  const asOwner = (pc: PC): void => { component.pc = pc; component.showActions = true; };
  /** The viewer is the campaign's DM, on the cross-link view of a member. */
  const asDm = (pc: PC): void => { component.pc = pc; component.editable = true; };

  beforeEach(() => {
    pcService = jasmine.createSpyObj<PCService>('PCService', ['updatePC', 'updatePCAsDm', 'setAttunement']);
    const followerService = jasmine.createSpyObj<FollowerService>('FollowerService', ['update', 'list'],
      { changes$: new Subject<{ pcId: number }>() });
    component = TestBed.runInInjectionContext(() => new CharacterSheetComponent(
      pcService, jasmine.createSpyObj<GrantService>('GrantService', ['grantToPc']),
      jasmine.createSpyObj<SessionService>('SessionService', ['refresh']), followerService,
      TestBed.inject(UiStateService)));
    notifyError = spyOn(TestBed.inject(NotificationService), 'error');
  });

  describe('who may change it', () => {
    it('the owner, in a campaign or not', () => {
      asOwner(wizard());
      expect(component.canAttune).toBeTrue();
      asOwner(wizard({ campaignId: null }));
      expect(component.canAttune).toBeTrue();
    });

    it('the owner on the sheet embedded in a live session', () => {
      component.pc = wizard();
      component.showActions = false;
      component.inventoryEditable = true;
      expect(component.canAttune).toBeTrue();
    });

    it('the DM of the campaign', () => {
      asDm(wizard());
      expect(component.canAttune).toBeTrue();
    });

    it('not a read-only viewer, and not on a follower\'s sheet', () => {
      component.pc = wizard();
      component.showActions = false;
      expect(component.canAttune).toBeFalse();

      asOwner(wizard());
      component.followerMode = true;
      expect(component.canAttune).toBeFalse();
    });

    it('ignores a request from a viewer who may not', () => {
      component.pc = wizard();
      component.showActions = false;
      component.onAttunementRequested({ index: 0, attuned: true, name: 'Staff' });
      expect(pcService.setAttunement).not.toHaveBeenCalled();
    });
  });

  describe('a change', () => {
    it('goes to the attunement endpoint, never a sheet save, and shows the inventory it answers with', () => {
      pcService.setAttunement.and.returnValue(of(ATTUNED));
      asOwner(wizard());

      component.onAttunementRequested({ index: 0, attuned: true, name: 'Staff' });

      expect(pcService.setAttunement).toHaveBeenCalledOnceWith(7, 0, true, 'Staff');
      expect(pcService.updatePC).not.toHaveBeenCalled();
      expect(pcService.updatePCAsDm).not.toHaveBeenCalled();
      expect(component.pc.inventory).toEqual(ATTUNED);
      expect(component.attunementBusy()).toBeFalse();
      expect(notifyError).not.toHaveBeenCalled();
    });

    it('is the same call for the DM: the server tells who is asking', () => {
      pcService.setAttunement.and.returnValue(of(ATTUNED));
      asDm(wizard());
      component.onAttunementRequested({ index: 0, attuned: true, name: 'Staff' });
      expect(pcService.setAttunement).toHaveBeenCalledOnceWith(7, 0, true, 'Staff');
      expect(pcService.updatePCAsDm).not.toHaveBeenCalled();
    });

    it('holds a second click until the first has answered', () => {
      const answer = new Subject<PcItem[]>();
      pcService.setAttunement.and.returnValue(answer);
      asOwner(wizard());

      component.onAttunementRequested({ index: 0, attuned: true, name: 'Staff' });
      expect(component.attunementBusy()).toBeTrue();
      component.onAttunementRequested({ index: 0, attuned: true, name: 'Staff' });
      expect(pcService.setAttunement).toHaveBeenCalledTimes(1);

      answer.next(ATTUNED);
      answer.complete();
      expect(component.attunementBusy()).toBeFalse();
    });

    it('reports a refusal through the toast, with the error, and leaves the sheet as it was', () => {
      const refusal = { status: 409, error: { message: 'Already attuned to 3 items.' } };
      pcService.setAttunement.and.returnValue(throwError(() => refusal));
      const pc = wizard();
      asOwner(pc);

      component.onAttunementRequested({ index: 0, attuned: true, name: 'Staff' });

      // NotificationService.error shows the server's own message for a 4xx.
      expect(notifyError).toHaveBeenCalledOnceWith('Could not change the attunement. Try again.', refusal);
      expect(component.pc).toBe(pc);
      expect(component.attunementBusy()).toBeFalse();
    });
  });
});
