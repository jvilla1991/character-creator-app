import { VitalsStripComponent } from './vitals-strip.component';
import { TestBed } from '@angular/core/testing';
import { PC, PcItem } from '../../../models/pc';
import { followerToPc } from '../../../models/follower';
import { buildVestigeStatBlock } from '../../../models/vestige-companion';

describe('VitalsStripComponent', () => {
  let component: VitalsStripComponent;

  const basePc = (inventory: PcItem[] = []): PC =>
    ({ id: 1, name: 'X', clazz: 'Fighter', level: 4, playerName: 'P', inventory } as PC);

  beforeEach(() => {
    component = TestBed.runInInjectionContext(() => new VitalsStripComponent());
  });

  describe('hitDie', () => {
    it("is the class's die for a character", () => {
      component.pc = basePc();
      expect(component.hitDie).toBe(10);
    });

    it("is a d6 on a vestige companion's sheet, as its stat block says", () => {
      const vestige = followerToPc(
        { id: 9, pcId: 1, name: 'Vestige', kind: 'COMPANION', statBlock: buildVestigeStatBlock({
          type: 'Fiend', level: 5, charisma: 16, prof: 3, languages: [],
        }) },
        basePc(),
      );
      component.pc = vestige;
      expect(component.hitDie).toBe(6);
    });
  });

  describe('armorLabel', () => {
    it('lists the equipped armor by name', () => {
      component.pc = basePc([
        { name: 'Chain Mail', category: 'armor', qty: 1, equipped: true },
        { name: 'Shield', category: 'armor', qty: 1, equipped: true },
        { name: 'Longsword', category: 'weapon', qty: 1, equipped: true },
      ]);
      expect(component.armorLabel).toBe('Chain Mail & Shield');
    });

    it('is empty when nothing armor-like is equipped', () => {
      component.pc = basePc([
        { name: 'Leather Armor', category: 'armor', qty: 1, equipped: false },
        { name: 'Studded Leather', category: 'armor', qty: 1, equipped: true, status: 'dropped' },
      ]);
      expect(component.armorLabel).toBe('');
    });

    it('adds the DM adjustment lines after the armor', () => {
      component.pc = {
        ...basePc([{ name: 'Chain Shirt', category: 'armor', qty: 1, equipped: true }]),
        statAdjustments: { ac: [{ value: 1, label: 'Taunka' }, { value: -1, label: 'Cursed' }] },
      };
      expect(component.armorLabel).toBe('Chain Shirt, +1 Taunka, -1 Cursed');
    });

    it('shows the adjustment lines on their own when nothing is worn', () => {
      component.pc = { ...basePc(), statAdjustments: { ac: [{ value: 1, label: 'Taunka' }] } };
      expect(component.armorLabel).toBe('+1 Taunka');
    });

    it('names a calculated line the DM took out as not counted, instead of as worn', () => {
      component.pc = {
        ...basePc([
          { name: 'Chain Shirt', category: 'armor', qty: 1, equipped: true, armorClass: '13 + Dex modifier (max 2)' },
          { name: 'Shield', category: 'armor', qty: 1, equipped: true, armorClass: '+2' },
        ]),
        statAdjustments: { ac: [{ value: 1, label: 'Taunka' }], acRemoved: [{ value: 1, label: 'Shield' }] },
      };
      expect(component.armorLabel).toBe('Chain Shirt, +1 Taunka, Shield not counted');
    });

    it('says when Dexterity is not counted', () => {
      component.pc = { ...basePc(), statAdjustments: { acRemoved: [{ value: 1, label: 'Dexterity' }] } };
      expect(component.armorLabel).toBe('Dexterity not counted');
    });

    it('says nothing about a removal whose line is not there', () => {
      component.pc = { ...basePc(), statAdjustments: { acRemoved: [{ value: 1, label: 'Plate' }] } };
      expect(component.armorLabel).toBe('');
    });
  });

  // --- AC breakdown button ---

  describe('AC breakdown', () => {
    const render = (inputs: Partial<VitalsStripComponent>) => {
      const fixture = TestBed.createComponent(VitalsStripComponent);
      Object.assign(fixture.componentInstance, { pc: { ...basePc(), ac: 16 }, ...inputs });
      fixture.detectChanges();
      return fixture;
    };

    it('asks the parent for the AC breakdown when a player clicks the number', () => {
      const fixture = render({ breakdownEnabled: true });
      let requested: string | undefined;
      fixture.componentInstance.breakdownRequested.subscribe(stat => (requested = stat));

      const button: HTMLButtonElement = fixture.nativeElement.querySelector('.breakdown-btn');
      expect(button.textContent?.trim()).toBe('16');
      expect(button.getAttribute('aria-label')).toBe('Armor class 16. Show how it is worked out');
      button.click();

      expect(requested).toBe('ac');
    });

    it('tells whoever may adjust that the breakdown can be changed', () => {
      const fixture = render({ breakdownEnabled: true, canAdjust: true, editable: true });
      const button: HTMLButtonElement = fixture.nativeElement.querySelector('.breakdown-btn');
      expect(button.classList).toContain('adjustable');
      expect(button.getAttribute('aria-label')).toBe('Armor class 16. Show how it is worked out and adjust it');
    });

    it('a DM clicking AC opens the breakdown, not the type-a-total editor', () => {
      const fixture = render({ breakdownEnabled: true, canAdjust: true, editable: true });
      let edit: unknown;
      let requested: string | undefined;
      fixture.componentInstance.editRequested.subscribe(r => (edit = r));
      fixture.componentInstance.breakdownRequested.subscribe(stat => (requested = stat));

      fixture.nativeElement.querySelector('.breakdown-btn').click();

      expect(requested).toBe('ac');
      expect(edit).toBeUndefined();
    });

    it('keeps the plain editable number where there is no breakdown (a follower)', () => {
      const fixture = render({ breakdownEnabled: false, editable: true });
      expect(fixture.nativeElement.querySelector('.breakdown-btn')).toBeNull();
    });
  });

  describe('initiative, speed and proficiency breakdowns', () => {
    const render = (inputs: Partial<VitalsStripComponent>, pc: Partial<PC> = {}) => {
      const fixture = TestBed.createComponent(VitalsStripComponent);
      Object.assign(fixture.componentInstance,
        { pc: { ...basePc(), ac: 16, init: 2, speed: 30, prof: 2, ...pc }, ...inputs });
      fixture.detectChanges();
      return fixture;
    };
    const buttons = (fixture: ReturnType<typeof render>): HTMLButtonElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('.breakdown-btn'));

    it('makes each of the four numbers a button that asks for its own breakdown', () => {
      const fixture = render({ breakdownEnabled: true });
      const requested: string[] = [];
      fixture.componentInstance.breakdownRequested.subscribe(stat => requested.push(stat));

      expect(buttons(fixture).map(b => b.textContent?.trim())).toEqual(['16', '+2', '30', '+2']);
      buttons(fixture).forEach(b => b.click());
      expect(requested).toEqual(['ac', 'init', 'speed', 'prof']);
    });

    it('names each number and its value for a screen reader', () => {
      const fixture = render({ breakdownEnabled: true, canAdjust: true }, { init: -1 });
      expect(buttons(fixture).map(b => b.getAttribute('aria-label'))).toEqual([
        'Armor class 16. Show how it is worked out and adjust it',
        'Initiative -1. Show how it is worked out and adjust it',
        'Speed 30 feet. Show how it is worked out and adjust it',
        'Proficiency bonus +2. Show how it is worked out and adjust it',
      ]);
    });

    it('a DM clicking one opens the breakdown, not the type-a-number editor', () => {
      const fixture = render({ breakdownEnabled: true, canAdjust: true, editable: true });
      let edit: unknown;
      fixture.componentInstance.editRequested.subscribe(r => (edit = r));
      buttons(fixture).forEach(b => b.click());
      expect(edit).toBeUndefined();
    });

    it('keeps plain typed numbers for a follower', () => {
      const fixture = render({ breakdownEnabled: false, editable: true });
      expect(buttons(fixture)).toEqual([]);
      expect(fixture.nativeElement.querySelectorAll('app-editable-number').length).toBeGreaterThanOrEqual(6);
    });
  });

  // --- DM edit modal requests ---

  describe('requestHp', () => {
    beforeEach(() => {
      component.pc = { ...basePc(), hp: { cur: 12, max: 20, temp: 3 } };
    });

    it('current HP: label, value, min 0, max = hp.max', () => {
      const req = captureRequest(() => component.requestHp('cur'));
      expect(req).toEqual(jasmine.objectContaining({ label: 'current HP', value: 12, min: 0, max: 20 }));
    });

    it('max HP: min 0, unbounded max', () => {
      const req = captureRequest(() => component.requestHp('max'));
      expect(req).toEqual(jasmine.objectContaining({ label: 'max HP', value: 20, min: 0, max: null }));
    });

    it('temporary HP: min 0, unbounded max', () => {
      const req = captureRequest(() => component.requestHp('temp'));
      expect(req).toEqual(jasmine.objectContaining({ label: 'temporary HP', value: 3, min: 0, max: null }));
    });

    it('apply is a pure builder that clamps current within [0, max]', () => {
      const req = captureRequest(() => component.requestHp('cur'));
      const result = req.apply(25); // over max
      expect(result.hp?.cur).toBe(20);
      expect(component.pc.hp?.cur).toBe(12); // original untouched
    });
  });

  describe('requestVital', () => {
    beforeEach(() => {
      component.pc = { ...basePc(), ac: 15, init: 2, speed: 30, prof: 3 };
    });

    it('AC: label matches the backend diff vocabulary, min 0', () => {
      const req = captureRequest(() => component.requestVital('ac'));
      expect(req).toEqual(jasmine.objectContaining({ label: 'AC', value: 15, min: 0, max: null }));
    });

    it('initiative: unbounded (min null)', () => {
      const req = captureRequest(() => component.requestVital('init'));
      expect(req).toEqual(jasmine.objectContaining({ label: 'initiative', value: 2, min: null, max: null }));
    });

    it('speed: min 0', () => {
      const req = captureRequest(() => component.requestVital('speed'));
      expect(req).toEqual(jasmine.objectContaining({ label: 'speed', min: 0 }));
    });

    it('apply is a pure builder', () => {
      const req = captureRequest(() => component.requestVital('ac'));
      const result = req.apply(18);
      expect(result.ac).toBe(18);
      expect(component.pc.ac).toBe(15); // original untouched
    });
  });

  function captureRequest(trigger: () => void) {
    let captured: any;
    component.editRequested.subscribe((r: any) => (captured = r));
    trigger();
    return captured;
  }
});
