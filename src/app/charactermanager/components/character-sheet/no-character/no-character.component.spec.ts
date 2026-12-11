import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { NoCharacterComponent } from './no-character.component';
import { PCService } from '../../../services/pc.service';
import { PC } from '../../../models/pc';

describe('NoCharacterComponent', () => {
  let fixture: ComponentFixture<NoCharacterComponent>;
  let pcs$: BehaviorSubject<PC[]>;
  let loadFailed: ReturnType<typeof signal<boolean>>;
  let pcService: jasmine.SpyObj<PCService>;

  const el = (): HTMLElement => fixture.nativeElement;
  // The line carries both the desktop and the phone wording; only one shows.
  const line = (): string => el().querySelector('.empty-sub')!.textContent!.replace(/\s+/g, ' ').trim();
  const labels = (): string[] =>
    Array.from(el().querySelectorAll('.empty-actions button')).map(b => b.textContent!.trim());

  beforeEach(() => {
    pcs$ = new BehaviorSubject<PC[]>([]);
    loadFailed = signal(false);
    pcService = jasmine.createSpyObj<PCService>('PCService', ['refreshPCs'],
      { pcs$: pcs$.asObservable(), loadFailed });
    TestBed.configureTestingModule({
      imports: [NoCharacterComponent],
      providers: [{ provide: PCService, useValue: pcService }],
    });
    fixture = TestBed.createComponent(NoCharacterComponent);
    fixture.detectChanges();
  });

  it('uses the shared page-level empty state', () => {
    expect(el().querySelector('app-empty-state .empty-title')!.textContent).toBe('No Character Selected');
  });

  it('with no characters: says so and offers Create a Character', () => {
    expect(line()).toBe('You have no characters yet. Create your first one to begin.');
    expect(labels()).toEqual(['Create a Character']);
  });

  it('with characters: points at the list for this width', () => {
    pcs$.next([{ id: 1, name: 'Lyra' } as PC]);
    fixture.detectChanges();
    expect(el().querySelector('.empty-sub .wide-only')!.textContent)
      .toBe('Pick a character from the list on the left, or create a new one.');
    expect(el().querySelector('.empty-sub .narrow-only')!.textContent)
      .toBe('Open the menu at the top left to pick a character, or create a new one.');
  });

  it('when the roster did not load: says so and offers Try again first', () => {
    loadFailed.set(true);
    fixture.detectChanges();
    expect(line()).toBe('Could not load your characters.');
    expect(labels()).toEqual(['Try again', 'Create a Character']);

    el().querySelector<HTMLButtonElement>('.empty-actions button')!.click();
    expect(pcService.refreshPCs).toHaveBeenCalledTimes(1);
  });

  it('emits forgeHero from Create a Character', () => {
    const emitted = jasmine.createSpy('forgeHero');
    fixture.componentInstance.forgeHero.subscribe(emitted);
    const create = Array.from(el().querySelectorAll<HTMLButtonElement>('.empty-actions button'))
      .find(b => b.textContent!.trim() === 'Create a Character')!;
    create.click();
    expect(emitted).toHaveBeenCalledTimes(1);
  });
});
