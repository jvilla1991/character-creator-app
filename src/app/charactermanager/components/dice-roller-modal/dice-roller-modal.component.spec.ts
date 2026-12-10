import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { A11yModule } from '@angular/cdk/a11y';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { of } from 'rxjs';
import { DiceRollerModalComponent } from './dice-roller-modal.component';
import { SessionService } from '../../services/session.service';
import { SessionState } from '../../models/session';

describe('DiceRollerModalComponent', () => {
  let component: DiceRollerModalComponent;
  let fixture: ComponentFixture<DiceRollerModalComponent>;
  let sessionService: jasmine.SpyObj<SessionService>;

  beforeEach(async () => {
    sessionService = jasmine.createSpyObj<SessionService>('SessionService', ['logRoll']);
    sessionService.logRoll.and.returnValue(of({} as SessionState));

    await TestBed.configureTestingModule({
    imports: [A11yModule, DragDropModule, DiceRollerModalComponent],
    providers: [{ provide: SessionService, useValue: sessionService }],
}).compileComponents();

    fixture = TestBed.createComponent(DiceRollerModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exposes dialog semantics and a labelled close button', () => {
    const root: HTMLElement = fixture.nativeElement.querySelector('.modal');
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.getAttribute('aria-modal')).toBe('true');
    const titleId = root.getAttribute('aria-labelledby')!;
    expect(fixture.nativeElement.querySelector('#' + titleId)?.textContent)
      .toContain('Dice Roller');
    const close: HTMLElement = fixture.nativeElement.querySelector('.dice-close');
    expect(close.getAttribute('aria-label')).toBe('Close dice roller');
  });

  it('adds dice to the field and counts them per type', () => {
    component.addDie(20);
    component.addDie(20);
    component.addDie(6);
    expect(component.totalDice).toBe(3);
    expect(component.countOf(20)).toBe(2);
    expect(component.countOf(6)).toBe(1);
  });

  it('cannot throw with an empty field', () => {
    expect(component.canThrow).toBeFalse();
    component.addDie(12);
    expect(component.canThrow).toBeTrue();
  });

  it('rolls every die into a valid face and totals them', fakeAsync(() => {
    component.addDie(6);
    component.addDie(20);
    component.throwButton();
    expect(component.phase).toBe('rolling');

    tick(5000); // let the flight + settle timers resolve
    expect(component.phase).toBe('result');

    for (const d of component.staged) {
      expect(d.value).toBeGreaterThanOrEqual(1);
      expect(d.value!).toBeLessThanOrEqual(d.sides);
    }
    const expectedTotal = component.staged.reduce((s, d) => s + (d.value ?? 0), 0);
    expect(component.grandTotal).toBe(expectedTotal);
  }));

  it('groups results into one breakdown row per die type', fakeAsync(() => {
    component.addDie(6);
    component.addDie(6);
    component.addDie(20);
    component.throwButton();
    tick(5000);

    const rows = component.breakdown;
    expect(rows.length).toBe(2);
    const d6row = rows.find(r => r.label.endsWith('d6'));
    expect(d6row?.rolls.length).toBe(2);
  }));

  it('emits close on cancel', () => {
    let closed = false;
    component.close.subscribe(() => (closed = true));
    component.cancel();
    expect(closed).toBeTrue();
  });

  // ── Grab-and-throw cluster gesture ────────────────────────────────────────
  // Synthetic PointerEvent-shaped objects, calling the handler methods
  // directly — matches this file's existing style of calling component
  // methods rather than dispatching real DOM events.

  function pointerEvent(x: number, y: number): PointerEvent {
    return {
      clientX: x,
      clientY: y,
      pointerId: 1,
      target: { setPointerCapture: () => undefined },
      preventDefault: () => undefined,
    } as unknown as PointerEvent;
  }

  beforeEach(() => {
    // Deterministic clock for gesture timing — real performance.now() would
    // make elapsed/velocity assertions flaky.
    let now = 0;
    spyOn(performance, 'now').and.callFake(() => now);
    (window as any).__advanceClock = (ms: number) => (now += ms);
  });

  it('a tap on the cluster (minimal movement, short duration) rolls at power 0.45', () => {
    component.addDie(6);
    component.onClusterPointerDown(pointerEvent(100, 100));
    (window as any).__advanceClock(50);
    component.onClusterPointerUp(pointerEvent(102, 101)); // 2px move, well under threshold

    expect(component.phase).toBe('rolling');
  });

  it('a slow drag below the flick threshold drops in place without rolling', () => {
    component.addDie(6);
    component.onClusterPointerDown(pointerEvent(100, 100));
    (window as any).__advanceClock(50);
    component.onClusterPointerMove(pointerEvent(120, 100)); // 20px over 50ms = 0.4px/ms
    (window as any).__advanceClock(400);
    component.onClusterPointerUp(pointerEvent(120, 100));

    expect(component.phase).toBe('staging');
    expect(component.canThrow).toBeTrue();
  });

  it('a fast flick above the threshold throws', () => {
    component.addDie(6);
    component.onClusterPointerDown(pointerEvent(100, 100));
    (window as any).__advanceClock(10);
    component.onClusterPointerMove(pointerEvent(300, 100)); // 200px over 10ms = 20px/ms
    component.onClusterPointerUp(pointerEvent(300, 100));

    expect(component.phase).toBe('rolling');
  });

  it('pointercancel resets drag state without rolling', () => {
    component.addDie(6);
    component.onClusterPointerDown(pointerEvent(100, 100));
    (window as any).__advanceClock(10);
    component.onClusterPointerMove(pointerEvent(300, 100));
    component.onClusterPointerCancel();

    expect(component.dragging).toBeFalse();
    expect(component.clusterX).toBe(0);
    expect(component.clusterY).toBe(0);
    expect(component.phase).toBe('staging');
  });

  // ── computeVelocity: pure function, direct unit tests ─────────────────────

  it('computeVelocity returns straight-line px/ms from the oldest windowed sample to release', () => {
    const samples = [{ x: 0, y: 0, t: 0 }];
    expect(component.computeVelocity(samples, { x: 100, y: 0, t: 100 })).toBeCloseTo(1, 5); // 100px / 100ms
  });

  it('computeVelocity handles diagonal movement via hypot', () => {
    const samples = [{ x: 0, y: 0, t: 0 }];
    // 30px / 100ms and 40px / 100ms → hypot(0.3, 0.4) = 0.5 px/ms
    expect(component.computeVelocity(samples, { x: 30, y: 40, t: 100 })).toBeCloseTo(0.5, 5);
  });

  it('computeVelocity uses only the oldest sample in the window, not a per-frame sum', () => {
    const samples = [
      { x: 0, y: 0, t: 0 },
      { x: 5, y: 0, t: 20 },
      { x: 40, y: 0, t: 40 },
    ];
    // straight line from the oldest sample (0,0 @ t=0) to release (100,0 @ t=100)
    expect(component.computeVelocity(samples, { x: 100, y: 0, t: 100 })).toBeCloseTo(1, 5);
  });

  it('computeVelocity returns 0 for an empty sample list', () => {
    expect(component.computeVelocity([], { x: 100, y: 0, t: 100 })).toBe(0);
  });

  it('computeVelocity avoids division by zero on a zero-duration window', () => {
    const samples = [{ x: 0, y: 0, t: 100 }];
    // dt is floored at 1ms — must not throw or return Infinity/NaN
    expect(Number.isFinite(component.computeVelocity(samples, { x: 5, y: 0, t: 100 }))).toBeTrue();
  });
  it('logs the roll to the session when sessionId and participantId are set', fakeAsync(() => {
    fixture.componentRef.setInput('sessionId', 42);
    fixture.componentRef.setInput('participantId', 7);
    component.addDie(6);
    component.addDie(6);
    component.throwButton();
    tick(5000);

    expect(sessionService.logRoll).toHaveBeenCalledTimes(1);
    const [sessionId, participantId, groups] = sessionService.logRoll.calls.mostRecent().args;
    expect(sessionId).toBe(42);
    expect(participantId).toBe(7);
    expect(groups.length).toBe(1);
    expect(groups[0].sides).toBe(6);
    expect(groups[0].rolls.length).toBe(2);
  }));

  it('does not log when sessionId is null (standalone/no-session roll)', fakeAsync(() => {
    fixture.componentRef.setInput('sessionId', null);
    fixture.componentRef.setInput('participantId', 7);
    component.addDie(6);
    component.throwButton();
    tick(5000);

    expect(sessionService.logRoll).not.toHaveBeenCalled();
  }));

  it('does not log when participantId is null', fakeAsync(() => {
    fixture.componentRef.setInput('sessionId', 42);
    fixture.componentRef.setInput('participantId', null);
    component.addDie(6);
    component.throwButton();
    tick(5000);

    expect(sessionService.logRoll).not.toHaveBeenCalled();
  }));

  // ── Modifier ──────────────────────────────────────────────────────────────

  describe('modifier', () => {
    const el = (): HTMLElement => fixture.nativeElement;
    const field = (): HTMLInputElement => el().querySelector<HTMLInputElement>('#dice-modifier')!;
    const steppers = (): HTMLButtonElement[] => Array.from(el().querySelectorAll<HTMLButtonElement>('.mod-step'));

    it('is added to the dice for the total, and can change after the roll', fakeAsync(() => {
      component.addDie(6);
      component.setModifier(5);
      component.throwButton();
      tick(5000);

      expect(component.grandTotal).toBe(component.diceTotal + 5);
      component.stepModifier(-7);
      expect(component.grandTotal).toBe(component.diceTotal - 2);
    }));

    it('keeps to whole numbers within the limit, and reads an emptied field as none', () => {
      component.setModifier('3');
      expect(component.modifier).toBe(3);
      component.setModifier('2.9');
      expect(component.modifier).toBe(2);
      component.setModifier(500);
      expect(component.modifier).toBe(99);
      component.setModifier(-500);
      expect(component.modifier).toBe(-99);
      component.setModifier('');
      expect(component.modifier).toBe(0);
      component.setModifier('abc');
      expect(component.modifier).toBe(0);
    });

    it('reads with its sign', () => {
      expect(component.signedModifier).toBe('+0');
      component.setModifier(4);
      expect(component.signedModifier).toBe('+4');
      component.setModifier(-1);
      expect(component.signedModifier).toBe('-1');
    });

    it('has a labelled field between two named steppers that write to it', () => {
      expect(el().querySelector('label[for="dice-modifier"]')!.textContent!.trim()).toBe('Modifier');
      expect(steppers().map(b => b.getAttribute('aria-label')))
        .toEqual(['Lower the modifier by 1', 'Raise the modifier by 1']);

      steppers()[1].click();
      steppers()[1].click();
      expect(component.modifier).toBe(2);
      expect(field().value).toBe('2');

      steppers()[0].click();
      steppers()[0].click();
      steppers()[0].click();
      expect(component.modifier).toBe(-1);
      expect(field().value).toBe('-1');
    });

    it('takes a typed number, and tidies the field when it is left', () => {
      field().value = '7';
      field().dispatchEvent(new Event('input'));
      expect(component.modifier).toBe(7);

      field().value = '';
      field().dispatchEvent(new Event('input'));
      expect(component.modifier).toBe(0);
      field().dispatchEvent(new Event('blur'));
      expect(field().value).toBe('0');
    });

    it('survives a second roll and a cleared field', fakeAsync(() => {
      component.setModifier(3);
      component.addDie(20);
      component.throwButton();
      tick(5000);
      component.rollAgain();
      tick(5000);
      expect(component.modifier).toBe(3);
      component.clear();
      expect(component.modifier).toBe(3);
    }));

    it('shows its own line in the result only when it is not zero', fakeAsync(() => {
      const labels = () => Array.from(el().querySelectorAll('.breakdown-label')).map(l => l.textContent!.trim());
      component.addDie(8);
      component.throwButton();
      tick(5000);
      fixture.detectChanges();
      expect(labels()).toEqual(['1d8']);

      component.setModifier(-2);
      fixture.detectChanges();
      expect(labels()).toEqual(['1d8', 'Modifier']);
      expect(el().querySelector('.result-total-num')!.textContent!.trim()).toBe(String(component.diceTotal - 2));
    }));

    it('says the roll log leaves it out, only for a roll that was logged with one', fakeAsync(() => {
      component.addDie(6);
      component.setModifier(2);
      component.throwButton();
      tick(5000);
      fixture.detectChanges();
      expect(component.logOmitsModifier).toBeFalse();   // no session: nothing was logged
      expect(el().querySelector('.breakdown-note')).toBeNull();

      fixture.componentRef.setInput('sessionId', 42);
      fixture.componentRef.setInput('participantId', 7);
      fixture.detectChanges();
      expect(el().querySelector('.breakdown-note')!.textContent!.trim())
        .toBe('The roll log shows the dice without the modifier.');

      component.setModifier(0);
      fixture.detectChanges();
      expect(el().querySelector('.breakdown-note')).toBeNull();
    }));
  });

  // ── Roll again ────────────────────────────────────────────────────────────

  describe('roll again', () => {
    const rollButton = (): HTMLButtonElement => fixture.nativeElement.querySelector('.dice-roll');

    it('throws the same dice again from a result', fakeAsync(() => {
      component.addDie(20);
      component.addDie(6);
      component.throwButton();
      tick(5000);
      const ids = component.staged.map(d => d.id);

      component.throwButton();
      expect(component.phase).toBe('rolling');
      tick(5000);

      expect(component.phase).toBe('result');
      expect(component.staged.map(d => d.id)).toEqual(ids);
      expect(component.staged.every(d => d.value !== undefined)).toBeTrue();
    }));

    it('does nothing while staging or while the dice fly', fakeAsync(() => {
      component.addDie(20);
      component.rollAgain();
      expect(component.phase).toBe('staging');

      component.throwButton();
      const flying = component.staged.map(d => d.value);
      component.rollAgain();
      component.throwButton();
      expect(component.staged.map(d => d.value)).toEqual(flying);
      tick(5000);
    }));

    it('logs each roll to the session', fakeAsync(() => {
      fixture.componentRef.setInput('sessionId', 42);
      fixture.componentRef.setInput('participantId', 7);
      component.addDie(6);
      component.throwButton();
      tick(5000);
      component.throwButton();
      tick(5000);
      expect(sessionService.logRoll).toHaveBeenCalledTimes(2);
    }));

    it('names the button Roll, then Roll Again once the dice have a result, until the dice change', fakeAsync(() => {
      component.addDie(20);
      expect(component.rollLabel).toBe('Roll');
      component.throwButton();
      expect(component.rollLabel).toBe('Roll');          // first flight
      tick(5000);
      expect(component.rollLabel).toBe('Roll Again');
      component.throwButton();
      expect(component.rollLabel).toBe('Roll Again');    // second flight: no flicker back
      tick(5000);
      component.addDie(6);
      expect(component.rollLabel).toBe('Roll');
    }));

    it('keeps the Roll button focusable while the dice fly, and off only with an empty field', fakeAsync(() => {
      fixture.detectChanges();
      expect(rollButton().disabled).toBeTrue();

      component.addDie(20);
      fixture.detectChanges();
      expect(rollButton().disabled).toBeFalse();
      expect(rollButton().getAttribute('aria-disabled')).toBeNull();

      rollButton().focus();
      rollButton().click();
      fixture.detectChanges();
      expect(component.phase).toBe('rolling');
      expect(rollButton().disabled).toBeFalse();
      expect(rollButton().getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(rollButton());

      tick(5000);
      fixture.detectChanges();
      expect(rollButton().getAttribute('aria-disabled')).toBeNull();
      expect(rollButton().textContent!.trim()).toBe('Roll Again');
      expect(document.activeElement).toBe(rollButton());
    }));
  });

  // ── Spoken result ─────────────────────────────────────────────────────────

  describe('announcement', () => {
    it('is empty until the dice settle, then names the total, the dice and the modifier', fakeAsync(() => {
      const region = (): HTMLElement => fixture.nativeElement.querySelector('[role="status"]');
      fixture.detectChanges();
      expect(region().textContent).toBe('');

      component.addDie(20);
      component.setModifier(3);
      component.throwButton();
      fixture.detectChanges();
      expect(region().textContent).toBe('');

      tick(5000);
      fixture.detectChanges();
      const d20 = component.staged[0].value!;
      expect(region().textContent).toBe(`Rolled ${d20 + 3}. 1d20: ${d20}. Modifier +3.`);

      component.throwButton();
      fixture.detectChanges();
      expect(region().textContent).toBe('');   // cleared in flight, so the next result is spoken
      tick(5000);
    }));

    it('leaves the modifier out when there is none', fakeAsync(() => {
      component.addDie(4);
      component.addDie(4);
      component.throwButton();
      tick(5000);
      const [a, b] = component.staged.map(d => d.value!);
      expect(component.announcement).toBe(`Rolled ${a + b}. 2d4: ${a}, ${b}.`);
    }));
  });
});
