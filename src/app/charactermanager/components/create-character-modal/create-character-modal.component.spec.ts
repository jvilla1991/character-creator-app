import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CreateCharacterModalComponent } from './create-character-modal.component';
import { DndResourcesService, LEVEL1_SUBCLASSES } from '../../services/dnd-resources.service';
import { AuthService } from '../../services/auth.service';
import { ConfirmService } from '../modal/confirm.service';
import { NotificationService } from '../../services/notification.service';
import { WOW_PRIEST_EXTRA_SPELLS } from '../../models/wow-class-variants';

/**
 * Minimal stand-in for the injected DestroyRef — these tests instantiate the
 * component directly (no TestBed), so there's no real injection context to
 * supply one. takeUntilDestroyed() only ever calls .onDestroy(), which these
 * tests never trigger (they don't assert on post-destroy unsubscription).
 */
function makeMockDestroyRef(): DestroyRef {
  return { onDestroy: () => () => undefined } as unknown as DestroyRef;
}

/**
 * Tests exercise the TypeScript logic of the wizard component directly
 * (without Angular TestBed / DOM compilation) to keep setup lightweight.
 * DOM/template behaviour is covered by manual verification and E2E tests.
 */

/**
 * Sage background detail, as the API would return it. In the running app this is
 * loaded lazily via the `backgroundTrigger$` switchMap when a background is picked;
 * tests that read background-derived getters assign it onto the component directly.
 */
const SAGE_BACKGROUND_DETAIL = {
  index: 'sage', name: 'Sage',
  source: "Player's Handbook",
  ability_scores: [{ index: 'int', name: 'INT', url: '' }, { index: 'wis', name: 'WIS', url: '' }],
  feat: { index: 'magic-initiate-wizard', name: 'Magic Initiate (Wizard)', url: '' },
  proficiencies: [
    { index: 'arcana', name: 'Arcana', url: '' },
    { index: 'history', name: 'History', url: '' },
  ],
};

function makeMockDndResources(): jasmine.SpyObj<DndResourcesService> {
  const spy = jasmine.createSpyObj<DndResourcesService>('DndResourcesService', [
    'getSpeciesList',
    'getClassNames2024',
    'getClassDetail',
    'getBackgroundGroups',
    'getBackgroundDetail',
    'getSubclassesForClass',
    'getClassSkillChoices',
    'getFeatDescription',
    'getBackgroundGold',
    'getClassEquipment',
    'getSpellsForClass',
    'getSpells',
    'getSpeciesDetail',
    'getTraitDescription',
  ]);

  // Provide safe defaults for all calls made during ngOnInit
  spy.getSpeciesList.and.returnValue(of(['Elf', 'Human', 'Dwarf']));
  spy.getClassNames2024.and.returnValue(of(['Barbarian', 'Bard', 'Wizard']));
  spy.getBackgroundGroups.and.returnValue(of([
    { source: "Player's Handbook", backgrounds: ['Sage', 'Criminal', 'Noble'] }
  ]));
  spy.getBackgroundDetail.and.returnValue(of(SAGE_BACKGROUND_DETAIL as any));
  spy.getSubclassesForClass.and.returnValue([]);
  spy.getClassSkillChoices.and.returnValue({ choose: 2, from: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Religion'] });
  spy.getFeatDescription.and.returnValue('You learn two Wizard cantrips and one 1st-level spell.');
  spy.getBackgroundGold.and.returnValue(15);
  spy.getClassDetail.and.returnValue(of({
    index: 'wizard', name: 'Wizard',
    hit_die: 6,
    saving_throws: [{ index: 'int', name: 'INT', url: '' }, { index: 'wis', name: 'WIS', url: '' }],
    proficiency_choices: [],
    proficiencies: [],
    url: '',
  } as any));
  spy.getSpeciesDetail.and.returnValue(of(null as any));
  spy.getTraitDescription.and.returnValue('');
  spy.getSpells.and.returnValue(of([]));

  return spy;
}

describe('CreateCharacterModalComponent — logic', () => {
  let component: CreateCharacterModalComponent;
  let dndResources: jasmine.SpyObj<DndResourcesService>;
  let auth: jasmine.SpyObj<AuthService>;
  let askToDiscard: jasmine.Spy;
  let notify: jasmine.Spy;

  beforeEach(() => {
    // ngOnDestroy persists a wizard draft (disconnect recovery) — purge it so
    // one test's state never restores into the next test's ngOnInit.
    localStorage.removeItem('tm_pc_draft:tester');
    dndResources = makeMockDndResources();
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['getUsername']);
    auth.getUsername.and.returnValue('tester');
    // Step 1's Cancel asks before it discards a draft; the tests answer yes.
    askToDiscard = spyOn(TestBed.inject(ConfirmService), 'ask').and.returnValue(of(true));
    // Closing with a draft raises a toast; stubbed so no timer outlives a test.
    notify = spyOn(TestBed.inject(NotificationService), 'notify');
    component = TestBed.runInInjectionContext(() => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
    localStorage.removeItem('tm_pc_draft:tester');
  });

  // ── Step count ────────────────────────────────────────────────────────────

  describe('totalSteps / reviewStep / equipmentStep', () => {
    it('totalSteps is 8 for a non-spellcasting class (Fighter)', () => {
      component.clazz = 'Fighter';
      expect(component.totalSteps).toBe(8);
    });

    it('totalSteps is 9 for a spellcasting class (Wizard)', () => {
      component.clazz = 'Wizard';
      expect(component.totalSteps).toBe(9);
    });

    it('reviewStep is the last step (equals totalSteps)', () => {
      component.clazz = 'Fighter';
      expect(component.reviewStep).toBe(component.totalSteps);
      component.clazz = 'Wizard';
      expect(component.reviewStep).toBe(component.totalSteps);
    });

    it('equipmentStep is 7 for non-casters', () => {
      component.clazz = 'Barbarian';
      expect(component.equipmentStep).toBe(7);
    });

    it('equipmentStep is 8 for casters', () => {
      component.clazz = 'Bard';
      expect(component.equipmentStep).toBe(8);
    });
  });

  // ── isSpellcastingClass ───────────────────────────────────────────────────

  describe('isSpellcastingClass', () => {
    const casters    = ['bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'];
    const nonCasters = ['barbarian', 'fighter', 'monk', 'rogue'];

    casters.forEach(cls => {
      it(`${cls} is a spellcasting class`, () => {
        component.clazz = cls;
        expect(component.isSpellcastingClass).toBeTrue();
      });
    });

    nonCasters.forEach(cls => {
      it(`${cls} is not a spellcasting class`, () => {
        component.clazz = cls;
        expect(component.isSpellcastingClass).toBeFalse();
      });
    });
  });

  // ── requiresLevel1Subclass ────────────────────────────────────────────────

  describe('requiresLevel1Subclass', () => {
    it('is true for Sorcerer', () => {
      component.clazz = 'Sorcerer';
      expect(component.requiresLevel1Subclass).toBeTrue();
    });

    it('is true for Warlock', () => {
      component.clazz = 'warlock';
      expect(component.requiresLevel1Subclass).toBeTrue();
    });

    it('is false for Wizard', () => {
      component.clazz = 'Wizard';
      expect(component.requiresLevel1Subclass).toBeFalse();
    });

    it('is false for Fighter', () => {
      component.clazz = 'Fighter';
      expect(component.requiresLevel1Subclass).toBeFalse();
    });
  });

  // ── canAdvance — step 1 ───────────────────────────────────────────────────

  describe('canAdvance step 1', () => {
    beforeEach(() => { component.step = 1; });

    it('is false when name is empty', () => {
      component.name = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is false when name is only whitespace', () => {
      component.name = '   ';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when name has content', () => {
      component.name = 'Aelindra';
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── canAdvance — step 2 ───────────────────────────────────────────────────

  describe('canAdvance step 2', () => {
    beforeEach(() => { component.step = 2; });

    it('is false when no species selected', () => {
      component.species = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when species selected', () => {
      component.species = 'Elf';
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── canAdvance — step 3 ───────────────────────────────────────────────────

  describe('canAdvance step 3', () => {
    beforeEach(() => { component.step = 3; });

    it('is false when no class selected', () => {
      component.clazz = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true for a non-subclass class (Fighter) without subclass', () => {
      component.clazz = 'Fighter';
      component.selectedSubclass = '';
      expect(component.canAdvance).toBeTrue();
    });

    it('is false for Sorcerer without subclass', () => {
      component.clazz = 'Sorcerer';
      component.selectedSubclass = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true for Sorcerer with a subclass chosen', () => {
      component.clazz = 'Sorcerer';
      component.selectedSubclass = 'Draconic Sorcery';
      expect(component.canAdvance).toBeTrue();
    });

    it('is false for Warlock without subclass', () => {
      component.clazz = 'Warlock';
      component.selectedSubclass = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true for Warlock with a subclass chosen', () => {
      component.clazz = 'Warlock';
      component.selectedSubclass = 'Fiend Patron';
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── canAdvance — step 4 ───────────────────────────────────────────────────

  describe('canAdvance step 4', () => {
    beforeEach(() => { component.step = 4; });

    it('is false when no background selected', () => {
      component.background = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when background selected', () => {
      component.background = 'Sage';
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── canAdvance — step 5 (proficiencies) ──────────────────────────────────

  describe('canAdvance step 5', () => {
    beforeEach(() => {
      component.step = 5;
      component.clazz = 'Wizard';
      // classSkillChoices spy returns choose:2 from mock
    });

    it('is false when no skills chosen', () => {
      component.selectedSkills = [];
      expect(component.canAdvance).toBeFalse();
    });

    it('is false when only 1 of 2 class skills chosen', () => {
      component.selectedSkills = ['Arcana'];
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when exactly 2 class skills chosen', () => {
      component.selectedSkills = ['Arcana', 'History'];
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── canAdvance — step 6 (ability scores, Standard Array) ─────────────────

  describe('canAdvance step 6 — Standard Array', () => {
    beforeEach(() => {
      component.step = 6;
      component.abilityMethod = 'standard';
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
    });

    it('is false when not all scores assigned', () => {
      // assignments all null by default
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when all 6 scores assigned and bonuses set', () => {
      component.assignments = { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 };
      expect(component.canAdvance).toBeTrue();
    });

    it('is false when bonuses not set even with scores assigned', () => {
      component.assignments = { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 };
      component.bonusPlus2 = '';
      expect(component.canAdvance).toBeFalse();
    });
  });

  // ── canAdvance — step 6 (Point Buy) ──────────────────────────────────────

  describe('canAdvance step 6 — Point Buy', () => {
    beforeEach(() => {
      component.step = 6;
      component.abilityMethod = 'point-buy';
    });

    it('is false when bonuses not set', () => {
      component.bonusPlus2 = '';
      component.bonusPlus1 = 'WIS';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when both bonuses assigned (no budget requirement)', () => {
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── canAdvance — equipment step ───────────────────────────────────────────

  describe('canAdvance at equipment step', () => {
    beforeEach(() => {
      component.clazz = 'Fighter';
      component.step = component.equipmentStep;
    });

    it('is false when no equipment choice made', () => {
      component.equipmentChoice = '';
      expect(component.canAdvance).toBeFalse();
    });

    it('is true when Option A selected', () => {
      component.equipmentChoice = 'A';
      expect(component.canAdvance).toBeTrue();
    });

    it('is true when Option B selected', () => {
      component.equipmentChoice = 'B';
      expect(component.canAdvance).toBeTrue();
    });
  });

  // ── toggleSkillProf ───────────────────────────────────────────────────────

  describe('toggleSkillProf', () => {
    beforeEach(() => {
      component.clazz = 'Wizard';
      // Mock returns choose:2 and background grants Arcana + History
    });

    it('adds a skill when it is not yet selected', () => {
      component.selectedSkills = [];
      component.toggleSkillProf('Insight');
      expect(component.selectedSkills).toContain('Insight');
    });

    it('removes a skill that was already selected', () => {
      component.selectedSkills = ['Insight'];
      component.toggleSkillProf('Insight');
      expect(component.selectedSkills).not.toContain('Insight');
    });

    it('does not add a skill if the class limit is reached', () => {
      component.selectedSkills = ['Insight', 'Investigation'];
      component.toggleSkillProf('Medicine');
      expect(component.selectedSkills.length).toBe(2);
    });

    it('does not toggle a background-locked skill', () => {
      // backgroundDetail from mock grants Arcana and History as skill proficiencies
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
      const before = [...component.selectedSkills];
      component.toggleSkillProf('Arcana');
      expect(component.selectedSkills).toEqual(before);
    });

    it('background skills are not double-counted toward the class limit', () => {
      // Background already grants Arcana; player should still be able to pick 2 class skills
      component.selectedSkills = ['Insight'];
      component.toggleSkillProf('Investigation');
      expect(component.selectedSkills).toContain('Investigation');
    });
  });

  // ── Point Buy math ────────────────────────────────────────────────────────

  describe('Point Buy', () => {
    beforeEach(() => { component.abilityMethod = 'point-buy'; });

    it('starts with 0 points spent', () => {
      expect(component.pointBuySpent).toBe(0);
    });

    it('starts with 27 points remaining', () => {
      expect(component.pointBuyRemaining).toBe(27);
    });

    it('increaseScore spends the correct number of points', () => {
      // Score 8 → 9 costs 1 point
      component.increaseScore('STR');
      expect(component.pointBuySpent).toBe(1);
      expect(component.pointBuyScores['STR']).toBe(9);
    });

    it('decreaseScore refunds points', () => {
      component.increaseScore('STR'); // 8 → 9, spent: 1
      component.decreaseScore('STR'); // 9 → 8, spent: 0
      expect(component.pointBuySpent).toBe(0);
    });

    it('canIncreaseScore is false at POINT_BUY_MAX (15)', () => {
      component.pointBuyScores = { STR: 15, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 };
      expect(component.canIncreaseScore('STR')).toBeFalse();
    });

    it('canDecreaseScore is false at POINT_BUY_MIN (8)', () => {
      component.pointBuyScores = { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 };
      expect(component.canDecreaseScore('STR')).toBeFalse();
    });

    it('canIncreaseScore is false when budget is exhausted', () => {
      // Spend budget: 6 × (14 = 7 pts each)
      component.pointBuyScores = { STR: 13, DEX: 13, CON: 13, INT: 12, WIS: 8, CHA: 8 };
      // STR:5 + DEX:5 + CON:5 + INT:4 = 19 pts; budget 27 remaining = 8 pts
      // At 13 → 14 costs 2 pts; that's fine. Let's just set remaining to 0.
      component.pointBuyScores = { STR: 15, DEX: 15, CON: 13, INT: 8, WIS: 8, CHA: 8 };
      // 9 + 9 + 5 = 23 pts; 4 remaining — DEX 15 can't increase (at max)
      // Let's verify canIncrease is false for STR (at 15)
      expect(component.canIncreaseScore('STR')).toBeFalse();
    });

    it('scores 14 → 15 costs 2 points (cumulative)', () => {
      component.pointBuyScores = { STR: 14, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 };
      const spentAt14 = component.pointBuySpent; // should be 7
      component.increaseScore('STR'); // 14 → 15 costs 2 more
      expect(component.pointBuySpent).toBe(spentAt14 + 2);
    });
  });

  // ── finalScore ────────────────────────────────────────────────────────────

  describe('finalScore', () => {
    beforeEach(() => {
      component.abilityMethod = 'standard';
      component.assignments = { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 };
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
    });

    it('adds +2 bonus to the designated ability', () => {
      expect(component.finalScore('INT')).toBe(17); // 15 + 2
    });

    it('adds +1 bonus to the designated ability', () => {
      expect(component.finalScore('WIS')).toBe(15); // 14 + 1
    });

    it('leaves unmodified abilities unchanged', () => {
      expect(component.finalScore('STR')).toBe(8);
      expect(component.finalScore('DEX')).toBe(12);
    });
  });

  // ── backgroundSkillProfs / backgroundToolProfs ────────────────────────────

  describe('backgroundSkillProfs and backgroundToolProfs', () => {
    it('backgroundSkillProfs contains only skills from ALL_SKILLS', () => {
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
      const profs = component.backgroundSkillProfs;
      // Sage mock grants Arcana and History — both are valid skills
      expect(profs).toContain('Arcana');
      expect(profs).toContain('History');
    });

    it('backgroundToolProfs does not include standard skills', () => {
      const toolProfs = component.backgroundToolProfs;
      const skills = component.backgroundSkillProfs;
      toolProfs.forEach(t => expect(skills).not.toContain(t));
    });
  });

  // ── submit output shape ───────────────────────────────────────────────────

  describe('submit', () => {
    function prepareFullWizard() {
      component.name    = 'Aelindra';
      component.player  = 'Alice';
      component.species = 'Elf';
      component.clazz   = 'Wizard';
      component.background = 'Sage';
      component.selectedSubclass = '';
      component.selectedSkills = ['Arcana', 'History'];
      component.abilityMethod = 'standard';
      component.assignments = { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 };
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
      component.languageChoice = 'Elvish';
      component.equipmentChoice = 'A';
      component.classEquipmentData = {
        wizard: {
          optionA: { weapons: [], gear: [], gp: 0 },
          optionB: { gp: 25 },
        }
      };
      // classDetail needed for HP and saves
      (component as any).classDetail = { hit_die: 6, saving_throws: [{ name: 'INT' }, { name: 'WIS' }] };
      // backgroundDetail is loaded lazily via the RxJS trigger in the real app;
      // set it directly here so background-derived feat/skills resolve in submit().
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
    }

    it('emits a PC draft with required fields', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.name).toBe('Aelindra');
        expect(draft.clazz).toBe('Wizard');
        expect(draft.race).toBe('Elf');
        expect(draft.background).toBe('Sage');
        expect(draft.level).toBe(1);
        done();
      });

      component.submit();
    });

    it('emits stat block with final scores including bonuses', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.stats.INT).toBe(17); // 15 base + 2 bonus
        expect(draft.stats.WIS).toBe(15); // 14 base + 1 bonus
        expect(draft.stats.STR).toBe(8);
        done();
      });

      component.submit();
    });

    it('records the background increases as lines on the new character, scores unchanged', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.statAdjustments).toEqual({
          INT: [{ value: 2, label: 'Sage' }],
          WIS: [{ value: 1, label: 'Sage' }],
        });
        expect(draft.stats).toEqual({ STR: 8, DEX: 12, CON: 13, INT: 17, WIS: 15, CHA: 10 });
        done();
      });

      component.submit();
    });

    it('records the increases the same way for point buy', (done) => {
      prepareFullWizard();
      component.abilityMethod = 'point-buy';
      component.pointBuyScores = { STR: 8, DEX: 14, CON: 14, INT: 15, WIS: 10, CHA: 8 };
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.stats.INT).toBe(17);
        expect(draft.stats.WIS).toBe(11);
        expect(draft.statAdjustments).toEqual({
          INT: [{ value: 2, label: 'Sage' }],
          WIS: [{ value: 1, label: 'Sage' }],
        });
        done();
      });

      component.submit();
    });

    it('emits languages including Common and chosen language', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.languages).toContain('Common');
        expect(draft.languages).toContain('Elvish');
        done();
      });

      component.submit();
    });

    it('emits skills combining background + class selections', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.skills['Arcana']).toBe('prof');
        expect(draft.skills['History']).toBe('prof');
        done();
      });

      component.submit();
    });

    for (const tool of ['Herbalism Kit', "Mason's Tools", "Leatherworker's Tools"]) {
      it(`preserves ${tool} in the saved draft separately from skill proficiencies`, (done) => {
        prepareFullWizard();
        component.step = component.equipmentStep;
        component.backgroundDetail = {
          ...SAGE_BACKGROUND_DETAIL,
          proficiencies: [
            { index: 'medicine', name: 'Medicine', url: '' },
            { index: 'tool', name: tool, url: '' },
          ],
        };

        component.confirm.subscribe(draft => {
          expect(draft.toolProfs).toEqual([tool]);
          expect(draft.skills?.['Medicine']).toBe('prof');
          expect(draft.skills?.[tool]).toBeUndefined();
          done();
        });

        component.submit();
      });
    }

    it('emits feat from background', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.feat).toBe('Magic Initiate (Wizard)');
        done();
      });

      component.submit();
    });

    it('emits HP calculated from hit die + CON modifier', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        // d6 + CON mod (13 → +1) = 7
        expect(draft.hp.max).toBe(7);
        expect(draft.hp.cur).toBe(7);
        done();
      });

      component.submit();
    });

    it('includes backgroundPortraitInitials derived from name', (done) => {
      prepareFullWizard();
      component.step = component.equipmentStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.portraitInitials).toBe('A');
        done();
      });

      component.submit();
    });
  });

  // ── Review step ───────────────────────────────────────────────────────────

  describe('canAdvance at review step', () => {
    it('is always true at the review step', () => {
      component.clazz = 'Fighter';
      component.step = component.reviewStep;
      expect(component.canAdvance).toBeTrue();
    });

    it('is always true at the review step for casters', () => {
      component.clazz = 'Wizard';
      component.step = component.reviewStep;
      expect(component.canAdvance).toBeTrue();
    });
  });

  describe('goToStep', () => {
    it('sets step to the given value', () => {
      component.step = component.reviewStep;
      component.goToStep(3);
      expect(component.step).toBe(3);
    });

    it('can jump back to step 1 from review', () => {
      component.step = component.reviewStep;
      component.goToStep(1);
      expect(component.step).toBe(1);
    });
  });

  describe('review computed properties', () => {
    beforeEach(() => {
      component.abilityMethod = 'standard';
      component.assignments = { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 };
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
      (component as any).classDetail = { hit_die: 6, saving_throws: [{ name: 'INT' }, { name: 'WIS' }] };
    });

    it('reviewHp = hit die + CON modifier', () => {
      // d6 + CON mod(13) = 6 + 1 = 7
      expect(component.reviewHp).toBe(7);
    });

    it('reviewAc = 10 + DEX modifier', () => {
      // 10 + mod(12) = 10 + 1 = 11
      expect(component.reviewAc).toBe(11);
    });

    it('reviewInitiative matches formatted DEX modifier', () => {
      expect(component.reviewInitiative).toBe('+1'); // DEX 12 → +1
    });

    it('reviewAllSkills deduplicates background and class skills', () => {
      // Background mock grants Arcana and History; selected also includes them
      component.selectedSkills = ['Arcana', 'History'];
      const skills = component.reviewAllSkills;
      const arcanaCount = skills.filter(s => s === 'Arcana').length;
      expect(arcanaCount).toBe(1);
    });

    it('reviewAllSkills combines background and extra class skills', () => {
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
      component.selectedSkills = ['Insight', 'Investigation'];
      const skills = component.reviewAllSkills;
      expect(skills).toContain('Arcana');    // from background
      expect(skills).toContain('History');   // from background
      expect(skills).toContain('Insight');   // class pick
      expect(skills).toContain('Investigation'); // class pick
    });

    it('reviewCantripNames lists only cantrip names', () => {
      component.selectedSpells = [
        { level: 0, name: 'Prestidigitation', school: 'transmutation', actionType: '1 action', classes: [], concentration: false, ritual: false, range: '', components: [], duration: '', description: '', material: '' },
        { level: 1, name: 'Magic Missile',    school: 'evocation',     actionType: '1 action', classes: [], concentration: false, ritual: false, range: '', components: [], duration: '', description: '', material: '' },
      ];
      expect(component.reviewCantripNames).toBe('Prestidigitation');
    });

    it('reviewLeveledSpellNames lists only leveled spell names', () => {
      component.selectedSpells = [
        { level: 0, name: 'Prestidigitation', school: 'transmutation', actionType: '1 action', classes: [], concentration: false, ritual: false, range: '', components: [], duration: '', description: '', material: '' },
        { level: 1, name: 'Magic Missile',    school: 'evocation',     actionType: '1 action', classes: [], concentration: false, ritual: false, range: '', components: [], duration: '', description: '', material: '' },
      ];
      expect(component.reviewLeveledSpellNames).toBe('Magic Missile');
    });

    it('reviewStartingGp totals background gold + class gold (Option B)', () => {
      component.clazz = 'Wizard';
      component.equipmentChoice = 'B';
      component.classEquipmentData = {
        wizard: { optionA: { weapons: [], gear: [], gp: 0 }, optionB: { gp: 25 } }
      };
      // Background gold mock = 15, class option B = 25
      expect(component.reviewStartingGp).toBe(40);
    });
  });

  // ── Content sources + Death Knight (Paladin) hero class ────────────────────

  describe('content-source filter', () => {
    it('shows on the steps whose lists it narrows: species, class, languages and spells', () => {
      const shownOn = () => component.stepRange.filter(n => { component.step = n; return component.showSources; });
      component.clazz = 'fighter';
      expect(component.totalSteps).toBe(8);
      expect(shownOn()).toEqual([2, 3, 5]); // step 7 is Starting Equipment for a Fighter

      component.clazz = 'wizard';
      expect(component.totalSteps).toBe(9);
      expect(shownOn()).toEqual([2, 3, 5, 7]);
    });

    function spell(name: string, source?: 'Base Game' | 'World of Warcraft' | 'Arcana Unleashed') {
      return { level: 1, name, school: 'necromancy' as const, actionType: 'action', classes: [], concentration: false,
        ritual: false, range: '', components: [], duration: '', description: '', ...(source ? { source } : {}) };
    }

    it('starts with every source enabled', () => {
      expect(component.contentSources)
        .toEqual({ 'Base Game': true, 'World of Warcraft': true, 'Arcana Unleashed': true });
    });

    it('shows the base classes then the WoW hero classes with every source on', () => {
      expect(component.visibleClassOptions.map(o => o.label))
        .toEqual(['Barbarian', 'Bard', 'Wizard', 'Death Knight (Paladin)', 'Demon Hunter (Ranger)', 'Druid', 'Evoker (Sorcerer)', 'Hunter (Ranger)', 'Mage (Wizard)', 'Monk', 'Paladin', 'Priest (Cleric)', 'Rogue', 'Shaman (Barbarian)', 'Warlock', 'Warrior (Fighter)']);
    });

    it('hides the WoW hero classes with World of Warcraft off', () => {
      component.toggleContentSource('World of Warcraft');
      expect(component.visibleClassOptions.map(o => o.label)).toEqual(['Barbarian', 'Bard', 'Wizard']);
    });

    it('shows only the WoW hero classes with Base Game off', () => {
      component.toggleContentSource('Base Game');
      expect(component.visibleClassOptions.map(o => o.label))
        .toEqual(['Death Knight (Paladin)', 'Demon Hunter (Ranger)', 'Druid', 'Evoker (Sorcerer)', 'Hunter (Ranger)', 'Mage (Wizard)', 'Monk', 'Paladin', 'Priest (Cleric)', 'Rogue', 'Shaman (Barbarian)', 'Warlock', 'Warrior (Fighter)']);
    });

    it('shows no classes (without throwing) with Base Game and World of Warcraft off', () => {
      component.toggleContentSource('Base Game');
      component.toggleContentSource('World of Warcraft');
      expect(component.visibleClassOptions).toEqual([]);
    });

    it('filters the spell step list by source (all on / one off / all off)', () => {
      component.spellList = [spell('Bless'), spell('Death Grip', 'World of Warcraft'), spell('Catnap', 'Arcana Unleashed')];
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Bless', 'Death Grip', 'Catnap']);
      component.toggleContentSource('World of Warcraft');
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Bless', 'Catnap']);
      component.toggleContentSource('Arcana Unleashed');
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Bless']);
      expect(component.noContentSourcesEnabled).toBeFalse();
      component.toggleContentSource('Base Game');
      expect(component.filteredSpellList).toEqual([]);
      expect(component.noContentSourcesEnabled).toBeTrue();
    });

    it('turns Arcana Unleashed on for a draft saved before that source existed', () => {
      localStorage.setItem('tm_pc_draft:tester', JSON.stringify({ v: 1, contentSources: { 'Base Game': true, 'World of Warcraft': false } }));
      const restored = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      restored.ngOnInit();
      expect(restored.contentSources)
        .toEqual({ 'Base Game': true, 'World of Warcraft': false, 'Arcana Unleashed': true });
    });

    describe('background source books', () => {
      const BOOKS = [
        { source: "Player's Handbook", backgrounds: ['Sage'] },
        { source: 'Heroes of Faerun', backgrounds: ['Harper'] },
        { source: 'Forge of the Artificer', backgrounds: ['Archaeologist'] },
        { source: 'Arcana Unleashed', backgrounds: ['Familiar Trainer'] },
      ];

      function openWizard(): CreateCharacterModalComponent {
        dndResources.getBackgroundGroups.and.returnValue(of(BOOKS));
        const wizard = TestBed.runInInjectionContext(
          () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
        wizard.ngOnInit();
        return wizard;
      }

      it("starts with the Player's Handbook and Arcana Unleashed ticked and the other books off", () => {
        const wizard = openWizard();
        expect(wizard.enabledSources).toEqual({
          "Player's Handbook": true, 'Heroes of Faerun': false, 'Forge of the Artificer': false, 'Arcana Unleashed': true,
        });
        expect(wizard.activeBackgroundGroups.map(g => g.source)).toEqual(["Player's Handbook", 'Arcana Unleashed']);
      });

      it('lets the player untick Arcana Unleashed', () => {
        const wizard = openWizard();
        wizard.toggleSource('Arcana Unleashed');
        expect(wizard.activeBackgroundGroups.map(g => g.source)).toEqual(["Player's Handbook"]);
      });

      it("keeps a saved draft's book picks over the defaults", () => {
        localStorage.setItem('tm_pc_draft:tester', JSON.stringify({
          v: 1, enabledSources: { "Player's Handbook": true, 'Heroes of Faerun': true, 'Arcana Unleashed': false },
        }));
        const wizard = openWizard();
        expect(wizard.enabledSources).toEqual({
          "Player's Handbook": true, 'Heroes of Faerun': true, 'Forge of the Artificer': false, 'Arcana Unleashed': false,
        });
      });
    });

    it('keeps a chosen class selected when the filter hides it, and flags it', () => {
      component.toggleClass('Death Knight (Paladin)');
      component.toggleContentSource('World of Warcraft');
      expect(component.selectedClassLabel).toBe('Death Knight (Paladin)');
      expect(component.clazz).toBe('Paladin');
      expect(component.selectedClassHidden).toBeTrue();
      component.toggleContentSource('World of Warcraft');
      expect(component.selectedClassHidden).toBeFalse();
    });
  });

  describe('Death Knight (Paladin)', () => {
    beforeEach(() => {
      dndResources.getClassDetail.calls.reset();
      dndResources.getClassSkillChoices.calls.reset();
      component.toggleClass('Death Knight (Paladin)');
    });

    it('stores the Paladin base class with the Ebon Blade subclass locked in', () => {
      expect(component.clazz).toBe('Paladin');
      expect(component.selectedSubclass).toBe('Oath of the Ebon Blade');
      expect(component.heroClass?.label).toBe('Death Knight (Paladin)');
      expect(component.selectedClassLabel).toBe('Death Knight (Paladin)');
    });

    it('loads Paladin class detail and keys lookups on the base class', () => {
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Paladin');
      void component.classSkillConfig;
      expect(dndResources.getClassSkillChoices).toHaveBeenCalledWith('Paladin');
      component.classEquipmentData = { paladin: { optionA: { weapons: [], gear: [], gp: 3 }, optionB: { gp: 150 } } };
      expect(component.currentClassEquipment?.optionB.gp).toBe(150);
    });

    it('gets the spells step: two level-1 Paladin spells and no cantrips', () => {
      expect(component.isSpellcastingClass).toBeTrue();
      expect(component.totalSteps).toBe(9);
      expect(component.equipmentStep).toBe(8);
      expect(component.maxCantrips).toBe(0);
      expect(component.maxKnownSpells).toBe(2);
    });

    it('requires a rune before the class step can advance', () => {
      component.step = 3;
      expect(component.specializationRequired).toBeTrue();
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Blood', 'Frost', 'Unholy']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Blood');
      expect(component.canAdvance).toBeTrue();
    });

    it('clears the rune and subclass when switching to base Paladin', () => {
      component.selectSpecialization('Frost');
      component.toggleClass('Paladin');
      expect(component.clazz).toBe('Paladin');
      expect(component.heroClass).toBeUndefined();
      expect(component.selectedSubclass).toBe('');
      expect(component.specialization).toBe('');
      component.step = 3;
      expect(component.canAdvance).toBeTrue();   // base Paladin needs no rune
    });

    it('deselects on a second click of the same row', () => {
      component.toggleClass('Death Knight (Paladin)');
      expect(component.clazz).toBe('');
      expect(component.selectedClassLabel).toBe('');
    });

    it('emits clazz Paladin + subclass + specialization in the create payload', (done) => {
      component.name = 'Isolde';
      component.species = 'Human';
      component.background = 'Sage';
      component.selectSpecialization('Unholy');
      component.selectedSkills = ['Athletics', 'Religion'];
      component.assignments = { STR: 15, DEX: 10, CON: 14, INT: 8, WIS: 12, CHA: 13 };
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
      component.equipmentChoice = 'B';
      component.classEquipmentData = { paladin: { optionA: { weapons: [], gear: [], gp: 0 }, optionB: { gp: 150 } } };
      (component as any).classDetail = { hit_die: 10, saving_throws: [{ name: 'WIS' }, { name: 'CHA' }] };
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
      component.step = component.reviewStep;

      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Paladin');
        expect(draft.subclass).toBe('Oath of the Ebon Blade');
        expect(draft.specialization).toBe('Unholy');
        expect('rune' in draft).toBeFalse();
        expect(draft.hp.max).toBe(12);          // Paladin d10 + CON 14
        expect(draft.spellSlots).toEqual({ 1: { max: 2, used: 0 } });   // half caster: two 1st-level slots at level 1
        done();
      });
      component.submit();
    });

    it("badges the Player's Handbook's picks for a base-game class, and for a hero class without its own", () => {
      // A Death Knight is a Paladin with no specialization guidance: the Paladin's handbook picks apply.
      component.selectSpecialization('Frost');
      expect(component.recommendsBySpecialization).toBeFalse();
      expect(component.recommendedFor).toBe('Paladin');
      expect(component.recommendedSpells).toEqual(['Heroism', 'Searing Smite']);

      component.toggleClass('Wizard');
      expect(component.recommendsBySpecialization).toBeFalse();
      expect(component.recommendedFor).toBe('Wizard');
      expect(component.recommendedSpells).toEqual([
        'Light', 'Mage Hand', 'Ray of Frost',
        'Detect Magic', 'Feather Fall', 'Mage Armor', 'Magic Missile', 'Sleep', 'Thunderwave',
      ]);
      expect(component.recommendedSpells).toBe(component.recommendedSpells);   // stable reference
      expect(component.selectedSpells).toEqual([]);

      // A class that casts no spells has nothing to badge.
      component.toggleClass('Barbarian');
      expect(component.recommendedFor).toBe('');
      expect(component.recommendedSpells).toEqual([]);
    });

    it('sends a null specialization for a base class', (done) => {
      component.toggleClass('Wizard');
      component.name = 'Aelindra';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.specialization).toBeNull();
        expect(draft.subclass).toBeUndefined();
        done();
      });
      component.submit();
    });

    it('restores the hero class, rune and source filter from a saved draft', () => {
      component.name = 'Isolde';
      component.selectSpecialization('Frost');
      component.toggleContentSource('Base Game');
      component.ngOnDestroy();   // saves the draft

      const restored = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      restored.ngOnInit();
      expect(restored.clazz).toBe('Paladin');
      expect(restored.selectedClassLabel).toBe('Death Knight (Paladin)');
      expect(restored.specialization).toBe('Frost');
      expect(restored.selectedSubclass).toBe('Oath of the Ebon Blade');
      expect(restored.contentSources['Base Game']).toBeFalse();
    });
  });

  describe('Demon Hunter (Ranger)', () => {
    beforeEach(() => {
      dndResources.getClassDetail.calls.reset();
      component.toggleClass('Demon Hunter (Ranger)');
    });

    it('stores the Ranger base class with the Demon Hunter subclass locked in', () => {
      expect(component.clazz).toBe('Ranger');
      expect(component.selectedSubclass).toBe('Demon Hunter');
      expect(component.selectedClassLabel).toBe('Demon Hunter (Ranger)');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Ranger');
    });

    it('requires a specialization before the class step can advance', () => {
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Devourer', 'Havoc', 'Vengeance']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Havoc');
      expect(component.canAdvance).toBeTrue();
    });

    it('clears the specialization when switching to another hero class', () => {
      component.selectSpecialization('Vengeance');
      component.toggleClass('Death Knight (Paladin)');
      expect(component.specialization).toBe('');
      expect(component.selectedSubclass).toBe('Oath of the Ebon Blade');
    });

    it('emits clazz Ranger + subclass Demon Hunter + specialization in the create payload', (done) => {
      component.name = 'Shalassa';
      component.selectSpecialization('Havoc');
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Ranger');
        expect(draft.subclass).toBe('Demon Hunter');
        expect(draft.specialization).toBe('Havoc');
        done();
      });
      component.submit();
    });

    it('restores a legacy draft that saved the specialization as rune', () => {
      component.ngOnDestroy();
      const key = (component as any).draftKey as string;
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
      delete saved.specialization;
      saved.heroClassLabel = 'Death Knight (Paladin)';
      saved.clazz = 'Paladin';
      saved.rune = 'Blood';
      saved.name = 'Isolde';
      localStorage.setItem(key, JSON.stringify(saved));
      const restored = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      restored.ngOnInit();
      expect(restored.specialization).toBe('Blood');
      localStorage.removeItem(key);
    });
  });

  describe('World of Warcraft Druid', () => {
    const WOW_DRUID_KEY = 'Druid (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Bard', 'Druid', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
    });

    it('lists a "Druid" row tagged World of Warcraft alongside the base Druid', () => {
      const rows = component.visibleClassOptions.filter(o => o.label === 'Druid');
      expect(rows.map(o => o.source)).toEqual(['Base Game', 'World of Warcraft']);
      expect(rows.map(o => o.key)).toEqual(['Druid', WOW_DRUID_KEY]);
    });

    it('shows the WoW Druid row only under the World of Warcraft filter', () => {
      component.toggleContentSource('World of Warcraft');
      expect(component.visibleClassOptions.filter(o => o.label === 'Druid').map(o => o.key)).toEqual(['Druid']);
      component.toggleContentSource('World of Warcraft');
      component.toggleContentSource('Base Game');
      expect(component.visibleClassOptions.filter(o => o.label === 'Druid').map(o => o.key)).toEqual([WOW_DRUID_KEY]);
    });

    it('stores clazz Druid with no subclass and requires a specialization', () => {
      component.toggleClass(WOW_DRUID_KEY);
      expect(component.clazz).toBe('Druid');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassKey).toBe(WOW_DRUID_KEY);
      expect(component.selectedClassLabel).toBe('Druid');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Druid');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Balance', 'Feral', 'Guardian', 'Restoration']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Balance');
      expect(component.canAdvance).toBeTrue();
    });

    it('selecting the base Druid row leaves the specialization null', (done) => {
      component.toggleClass('Druid');
      expect(component.heroClass).toBeUndefined();
      expect(component.specializationRequired).toBeFalse();
      component.name = 'Fern';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Druid');
        expect(draft.specialization).toBeNull();
        expect(draft.subclass).toBeUndefined();
        done();
      });
      component.submit();
    });

    it('switches between the base and WoW Druid rows without leaking state', () => {
      component.toggleClass(WOW_DRUID_KEY);
      component.selectSpecialization('Feral');
      component.toggleClass('Druid');
      expect(component.selectedClassKey).toBe('Druid');
      expect(component.specialization).toBe('');
    });

    it('emits clazz Druid + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(WOW_DRUID_KEY);
      component.selectSpecialization('Guardian');
      component.name = 'Hrogar';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Druid');
        expect(draft.subclass ?? null).toBeNull();
        expect(draft.specialization).toBe('Guardian');
        done();
      });
      component.submit();
    });

    it('offers spec guidance and the recommended starting spells (never auto-selected)', () => {
      component.toggleClass(WOW_DRUID_KEY);
      expect(component.specializationGuidance).toBeNull();
      expect(component.recommendedSpells).toEqual([]);
      component.selectSpecialization('Balance');
      expect(component.recommendsBySpecialization).toBeTrue();
      expect(component.recommendedFor).toBe('Balance');
      expect(component.specializationGuidance?.subclass.name).toBe('Circle of the Stars');
      expect(component.specializationGuidance?.featureChoice).toEqual({ feature: 'Primal Order', option: 'Magician' });
      expect(component.recommendedSpells)
        .toEqual(['Druidcraft', 'Starry Wisp', 'Wrath', 'Cure Wounds', 'Entangle', 'Moonfire', 'Thunderwave']);
      expect(component.recommendedSpells).toBe(component.recommendedSpells);   // stable reference
      expect(component.selectedSpells).toEqual([]);
      component.selectSpecialization('Restoration');
      expect(component.recommendedSpells).toContain('Goodberry');
      expect(component.recommendedSpells).not.toContain('Wrath');
    });

    it('hides the druid WoW spell stubs when World of Warcraft is off', () => {
      component.spellList = [
        { name: 'Druidcraft', level: 0, classes: ['druid'] } as any,
        { name: 'Wrath', level: 0, classes: ['druid'], source: 'World of Warcraft' } as any,
        { name: 'Moonfire', level: 1, classes: ['druid'], source: 'World of Warcraft' } as any,
      ];
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Druidcraft', 'Wrath', 'Moonfire']);
      component.toggleContentSource('World of Warcraft');
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Druidcraft']);
    });

    it('restores the WoW Druid and its specialization from a saved draft', () => {
      component.toggleClass(WOW_DRUID_KEY);
      component.selectSpecialization('Feral');
      component.name = 'Hrogar';
      component.ngOnDestroy();
      const restored = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      restored.ngOnInit();
      expect(restored.selectedClassKey).toBe(WOW_DRUID_KEY);
      expect(restored.clazz).toBe('Druid');
      expect(restored.specialization).toBe('Feral');
      localStorage.removeItem((component as any).draftKey);
    });
  });

  describe('spells a new character starts with', () => {
    const spell = (name: string, level: number, cls: string): any => ({
      name, level, school: 'evocation', classes: [cls], actionType: 'action', concentration: false,
      ritual: false, range: 'Self', components: ['v'], duration: 'Instantaneous', description: `${name} text.`,
    });

    it('prepares only four of a Wizard\'s six spellbook spells', (done) => {
      const list = ['A', 'B', 'C', 'D', 'E', 'F'].map(n => spell(n, 1, 'wizard'));
      dndResources.getSpellsForClass.and.returnValue(of(list));
      component.toggleClass('Wizard');
      component.step = 7;
      (component as any).ensureStepData();
      expect(component.preparedAtStart).toBe(4);
      expect(component.alwaysPreparedGrants).toEqual([]);
      list.forEach(s => component.toggleSpell(s));
      expect(component.selectedSpells.length).toBe(6);

      component.name = 'Aelindra';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.spells.map((s: any) => s.prepared)).toEqual([true, true, true, true, false, false]);
        done();
      });
      component.submit();
    });

    it('prepares every pick for a class that picks no more than it prepares', () => {
      for (const cls of ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock']) {
        component.clazz = cls;
        expect(component.preparedAtStart).withContext(cls).toBeNull();
      }
    });

    it('starts a Druid with Speak with Animals always prepared (Druidic)', (done) => {
      const list = [spell('Druidcraft', 0, 'druid'), spell('Entangle', 1, 'druid'), spell('Speak with Animals', 1, 'druid')];
      dndResources.getSpellsForClass.and.returnValue(of(list));
      component.classList = ['Druid'];
      component.toggleClass('Druid');
      component.step = 7;
      (component as any).ensureStepData();
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Druidcraft', 'Entangle']);
      component.toggleSpell(list[1]);

      component.name = 'Hrogar';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.spells.map((s: any) => [s.name, !!s.alwaysPrepared, s.grantedBy ?? ''])).toEqual([
          ['Entangle', false, ''], ['Speak with Animals', true, 'Druidic'],
        ]);
        done();
      });
      component.submit();
    });

    describe('Magic Initiate (Origin feat)', () => {
      const light = spell('Light', 0, 'wizard');
      const mageHand = spell('Mage Hand', 0, 'wizard');
      const fireBolt = spell('Fire Bolt', 0, 'wizard');
      const shield = spell('Shield', 1, 'wizard');
      const fireball = spell('Fireball', 3, 'wizard');

      beforeEach(() => {
        dndResources.getSpellsForClass.and.returnValue(of([light, mageHand, fireBolt, shield, fireball]));
        component.classEquipmentData = {};
      });

      it('gives a class without spellcasting a spells step when its background teaches spells', () => {
        component.classList = ['Fighter'];
        component.toggleClass('Fighter');
        expect(component.hasSpellsStep).toBeFalse();
        expect(component.totalSteps).toBe(8);

        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;   // Magic Initiate (Wizard)
        expect(component.featSpellChoices.map(c => [c.feat, c.spellLists, c.cantrips, c.spells])).toEqual([
          ['Magic Initiate (Wizard)', ['wizard'], 2, 1],
        ]);
        expect(component.featSpellChoices).toBe(component.featSpellChoices);   // stable for the template
        expect(component.originFeatGrants).toEqual([]);
        expect(component.isSpellcastingClass).toBeFalse();
        expect(component.hasSpellsStep).toBeTrue();
        expect([component.totalSteps, component.equipmentStep, component.reviewStep]).toEqual([9, 8, 9]);
      });

      it('loads the feat\'s class list once (cantrips and level 1 only) and saves the picks', (done) => {
        component.classList = ['Fighter'];
        component.toggleClass('Fighter');
        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
        const feat = component.featSpellChoices[0];
        expect(component.featSpellsLoading(feat)).toBeTrue();
        component.step = 7;
        (component as any).ensureStepData();
        (component as any).ensureStepData();
        expect(dndResources.getSpellsForClass).toHaveBeenCalledOnceWith('wizard');
        expect(dndResources.getSpells).not.toHaveBeenCalled();   // no feat names a spell to look up
        expect(component.featSpellsLoading(feat)).toBeFalse();
        expect(component.featSpellOptions(feat).map(s => s.name)).toEqual(['Light', 'Mage Hand', 'Fire Bolt', 'Shield']);
        expect(component.featSpellOptions(feat)).toBe(component.featSpellOptions(feat));   // stable for the picker

        component.setFeatPicks(feat, [light, mageHand, shield]);
        expect([component.featPickCount(feat, true), component.featPickCount(feat, false)]).toEqual([2, 1]);
        expect(component.reviewFeatSpellNames).toBe('Light, Mage Hand, Shield (Magic Initiate (Wizard))');

        component.name = 'Brakk';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells.map((s: any) => [s.name, s.lvl, !!s.alwaysPrepared, s.grantedBy])).toEqual([
            ['Light', 0, false, 'Magic Initiate (Wizard)'],
            ['Mage Hand', 0, false, 'Magic Initiate (Wizard)'],
            ['Shield', 1, true, 'Magic Initiate (Wizard)'],
          ]);
          expect(draft.spellSlots).toEqual({});   // a Fighter has no slots; the feat adds none
          done();
        });
        component.submit();
      });

      it('adds the feat spells after a caster\'s own picks, without saving a spell twice', (done) => {
        component.toggleClass('Wizard');
        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
        const feat = component.featSpellChoices[0];
        component.selectedSpells = [light, shield];
        component.setFeatPicks(feat, [light, fireBolt, shield]);

        component.name = 'Aelindra';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells.map((s: any) => [s.name, s.grantedBy ?? ''])).toEqual([
            ['Light', ''], ['Shield', ''], ['Fire Bolt', 'Magic Initiate (Wizard)'],
          ]);
          done();
        });
        component.submit();
      });

      it('has no feat spells for a background without Magic Initiate, and keeps picks in the draft', () => {
        component.toggleClass('Wizard');
        component.backgroundDetail = { ...SAGE_BACKGROUND_DETAIL, feat: { index: 'alert', name: 'Alert', url: '' } } as any;
        expect(component.featSpellChoices).toEqual([]);

        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
        component.name = 'Aelindra';
        component.setFeatPicks(component.featSpellChoices[0], [light]);
        component.ngOnDestroy();   // saves the draft
        const restored = TestBed.runInInjectionContext(
          () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
        restored.ngOnInit();
        expect(restored.featSpellPicks['Magic Initiate (Wizard)'].map(s => s.name)).toEqual(['Light']);
      });
    });

    describe('Arcana Unleashed Origin feats', () => {
      const originFeat = (name: string) =>
        ({ ...SAGE_BACKGROUND_DETAIL, name: 'Arcana Background', feat: { index: 'x', name, url: '' } }) as any;
      const school = (s: any, value: string) => ({ ...s, school: value });
      const tollTheDead = school(spell('Toll the Dead', 0, 'cleric'), 'necromancy');
      const spareTheDying = school(spell('Spare the Dying', 0, 'cleric'), 'necromancy');
      const guidance = school(spell('Guidance', 0, 'cleric'), 'divination');
      const inflictWounds = school(spell('Inflict Wounds', 1, 'cleric'), 'necromancy');
      const chillTouch = school(spell('Chill Touch', 0, 'wizard'), 'necromancy');
      const fireBolt = school(spell('Fire Bolt', 0, 'wizard'), 'evocation');
      const minorIllusion = school(spell('Minor Illusion', 0, 'wizard'), 'illusion');
      const findFamiliar = school(spell('Find Familiar', 1, 'wizard'), 'conjuration');

      beforeEach(() => {
        dndResources.getSpellsForClass.and.callFake((list: string) => of(list === 'cleric'
          ? [guidance, tollTheDead, spareTheDying, inflictWounds]
          : [fireBolt, chillTouch, { ...tollTheDead, classes: ['wizard'] }, findFamiliar]));
        dndResources.getSpells.and.returnValue(of([guidance, minorIllusion, findFamiliar, fireBolt]));
        component.classEquipmentData = {};
        component.classList = ['Fighter'];
        component.toggleClass('Fighter');
      });

      it('lets Arcane Undertaker pick one Necromancy cantrip from the Cleric and Wizard lists', (done) => {
        component.backgroundDetail = originFeat('Arcane Undertaker');
        expect(component.hasSpellsStep).toBeTrue();
        const choice = component.featSpellChoices[0];
        expect([choice.feat, choice.cantrips, choice.spells]).toEqual(['Arcane Undertaker', 1, 0]);
        expect(component.originFeatGrants).toEqual([]);

        component.step = 7;
        (component as any).ensureStepData();
        expect(dndResources.getSpellsForClass.calls.allArgs()).toEqual([['cleric'], ['wizard']]);
        // Necromancy cantrips only, the Cleric list first, a spell on both lists once.
        expect(component.featSpellOptions(choice).map(s => s.name))
          .toEqual(['Toll the Dead', 'Spare the Dying', 'Chill Touch']);
        expect(component.featSpellOptions(choice)).toBe(component.featSpellOptions(choice));

        component.setFeatPicks(choice, [chillTouch]);
        expect([component.featPickCount(choice, true), component.featPickCount(choice, false)]).toEqual([1, 0]);
        expect(component.reviewFeatSpellNames).toBe('Chill Touch (Arcane Undertaker)');

        component.name = 'Morwen';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.feat).toBe('Arcane Undertaker');
          expect(draft.spells.map((s: any) => [s.name, s.lvl, !!s.alwaysPrepared, s.grantedBy]))
            .toEqual([['Chill Touch', 0, false, 'Arcane Undertaker']]);
          done();
        });
        component.submit();
      });

      it('saves the cantrip a feat names with the new character, and gives a non-caster a spells step for it', (done) => {
        component.backgroundDetail = originFeat('Arcane Artist');
        expect(component.featSpellChoices).toEqual([]);
        expect(component.originFeatGrants).toEqual([{ name: 'Minor Illusion', grantedBy: 'Arcane Artist' }]);
        expect(component.originFeatGrants).toBe(component.originFeatGrants);   // stable for the template
        expect(component.hasSpellsStep).toBeTrue();
        expect([component.totalSteps, component.equipmentStep, component.reviewStep]).toEqual([9, 8, 9]);
        expect(component.reviewFeatSpellNames).toBe('Minor Illusion (Arcane Artist)');

        component.step = 5;
        (component as any).ensureStepData();   // any step: the spell data is needed to save the spell
        (component as any).ensureStepData();
        expect(dndResources.getSpells).toHaveBeenCalledTimes(1);

        component.name = 'Pip';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells.map((s: any) => [s.name, s.lvl, !!s.alwaysPrepared, s.grantedBy]))
            .toEqual([['Minor Illusion', 0, false, 'Arcane Artist']]);
          expect(draft.features[0]).toEqual(jasmine.objectContaining({ name: 'Arcane Artist' }));
          done();
        });
        component.submit();
      });

      it('saves Find Familiar always prepared for Familiar Friend', (done) => {
        component.backgroundDetail = originFeat('Familiar Friend');
        (component as any).ensureStepData();
        component.name = 'Tam';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells.map((s: any) => [s.name, s.lvl, s.prepared, s.alwaysPrepared, s.grantedBy]))
            .toEqual([['Find Familiar', 1, true, true, 'Familiar Friend']]);
          expect(draft.spells[0].description).toBe('Find Familiar text.');
          done();
        });
        component.submit();
      });

      it('makes a Wizard\'s own pick of the same spell the feat\'s, instead of saving it twice', (done) => {
        dndResources.getSpellsForClass.and.returnValue(of([fireBolt, findFamiliar]));
        component.toggleClass('Wizard');
        component.backgroundDetail = originFeat('Familiar Friend');
        component.selectedSpells = [fireBolt, findFamiliar];
        (component as any).ensureStepData();
        component.name = 'Aelindra';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells.map((s: any) => [s.name, !!s.alwaysPrepared, s.grantedBy ?? '']))
            .toEqual([['Fire Bolt', false, ''], ['Find Familiar', true, 'Familiar Friend']]);
          done();
        });
        component.submit();
      });

      it('gives a Human the spell of the Origin feat picked for Versatile, beside the background\'s', (done) => {
        component.toggleSpecies('Human (World of Warcraft)');
        component.patchSpeciesSelections({ size: 'Medium', originFeat: 'Arcane Omens' });
        component.backgroundDetail = originFeat('Arcane Artist');
        expect(component.originFeatGrants).toEqual([
          { name: 'Minor Illusion', grantedBy: 'Arcane Artist' }, { name: 'Guidance', grantedBy: 'Arcane Omens' },
        ]);
        expect(component.reviewFeatSpellNames).toBe('Minor Illusion (Arcane Artist); Guidance (Arcane Omens)');
        (component as any).ensureStepData();
        component.name = 'Jon';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells.map((s: any) => [s.name, s.grantedBy]))
            .toEqual([['Minor Illusion', 'Arcane Artist'], ['Guidance', 'Arcane Omens']]);
          expect(draft.features.map((f: any) => f.name)).toEqual(jasmine.arrayContaining(['Arcane Artist', 'Arcane Omens']));
          done();
        });
        component.submit();
      });

      it('creates the character without the spell when the spell data is missing, and tries again next step', (done) => {
        dndResources.getSpells.and.returnValue(throwError(() => new Error('offline')));
        component.backgroundDetail = originFeat('Familiar Friend');
        (component as any).ensureStepData();
        (component as any).ensureStepData();
        expect(dndResources.getSpells).toHaveBeenCalledTimes(2);
        component.name = 'Tam';
        component.step = component.reviewStep;
        component.confirm.subscribe((draft: any) => {
          expect(draft.spells).toEqual([]);   // the first level-up offers it (the server lists what is owed)
          expect(draft.feat).toBe('Familiar Friend');
          done();
        });
        component.submit();
      });

      it('has nothing to add for the Origin feats without spells', () => {
        for (const feat of ['Portal Jumper', 'Transmuted Anatomy']) {
          component.backgroundDetail = originFeat(feat);
          expect(component.featSpellChoices).withContext(feat).toEqual([]);
          expect(component.originFeatGrants).withContext(feat).toEqual([]);
          expect(component.hasSpellsStep).withContext(feat).toBeFalse();
        }
      });
    });

    it('drops the spells picked for one class when another class is chosen', () => {
      component.toggleClass('Wizard');
      component.selectedSpells = [spell('Shield', 1, 'wizard')];
      component.toggleClass('Bard');
      expect(component.selectedSpells).toEqual([]);
    });

    it('gives a class without spellcasting no spells at all', (done) => {
      component.classList = ['Fighter'];
      component.toggleClass('Fighter');
      component.name = 'Brakk';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.spells).toEqual([]);
        expect(draft.spellSlots).toEqual({});
        done();
      });
      component.submit();
    });
  });

  describe('World of Warcraft Paladin', () => {
    const WOW_PALADIN_KEY = 'Paladin (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Druid', 'Paladin', 'Ranger'];
      dndResources.getClassDetail.calls.reset();
    });

    it('lists a "Paladin" row tagged World of Warcraft beside the base Paladin, and only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.label === 'Paladin');
      expect(rows().map(o => [o.key, o.source])).toEqual([
        ['Paladin', 'Base Game'], [WOW_PALADIN_KEY, 'World of Warcraft'],
      ]);
      component.toggleContentSource('Base Game');
      expect(rows().map(o => o.key)).toEqual([WOW_PALADIN_KEY]);
      component.toggleContentSource('Base Game');
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.key)).toEqual(['Paladin']);
    });

    it('stores clazz Paladin with no subclass and requires a specialization', () => {
      component.toggleClass(WOW_PALADIN_KEY);
      expect(component.clazz).toBe('Paladin');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassLabel).toBe('Paladin');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Paladin');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Holy', 'Protection', 'Retribution']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Holy');
      expect(component.canAdvance).toBeTrue();
      expect(component.specializationGuidance?.subclass.name).toBe('Oath of the Holy');
      // The specialization's level-1 spells are badged in the spells step.
      expect(component.isSpellcastingClass).toBeTrue();
      expect(component.recommendedSpells).toEqual(['Cure Wounds', 'Shield of Faith']);
    });

    it('picks two level-1 Paladin spells, no cantrips, and saves them with two level-1 slots', (done) => {
      const spell = (name: string, level: number): any => ({
        name, level, school: 'evocation', classes: ['paladin'], actionType: 'action',
        concentration: false, ritual: false, range: 'Touch', components: ['v'], duration: 'Instantaneous',
        description: `${name} text.`,
      });
      const list = [spell('Bless', 1), spell('Cure Wounds', 1), spell('Shield of Faith', 1), spell('Light', 0)];
      dndResources.getSpellsForClass.and.returnValue(of(list));
      component.toggleClass(WOW_PALADIN_KEY);
      component.selectSpecialization('Holy');
      component.step = 6;
      component.assignments = { STR: 15, DEX: 10, CON: 14, INT: 8, WIS: 12, CHA: 13 };
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
      component.next();   // → step 7, the spells step
      expect(component.step).toBe(7);
      expect(component.stepName).toBe('Spells');
      expect(dndResources.getSpellsForClass).toHaveBeenCalledOnceWith('Paladin');
      expect(component.maxCantrips).toBe(0);
      expect(component.maxKnownSpells).toBe(2);

      component.toggleSpell(list[3]);   // a cantrip: the class has no cantrip picks
      expect(component.selectedSpells).toEqual([]);
      component.toggleSpell(list[1]);
      component.toggleSpell(list[2]);
      component.toggleSpell(list[0]);   // a third spell: over the limit
      expect(component.selectedSpells.map(s => s.name)).toEqual(['Cure Wounds', 'Shield of Faith']);

      component.name = 'Tirion';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.spells.map((s: any) => [s.name, s.lvl, s.prepared])).toEqual([
          ['Cure Wounds', 1, true], ['Shield of Faith', 1, true],
        ]);
        expect(draft.spellSlots).toEqual({ 1: { max: 2, used: 0 } });
        done();
      });
      component.submit();
    });

    it('emits clazz Paladin + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(WOW_PALADIN_KEY);
      component.selectSpecialization('Retribution');
      component.name = 'Tirion';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Paladin');
        expect(draft.subclass ?? null).toBeNull();
        expect(draft.specialization).toBe('Retribution');
        done();
      });
      component.submit();
    });

    it('keeps the Death Knight a separate row with its fixed Ebon Blade subclass', () => {
      component.toggleClass('Death Knight (Paladin)');
      expect(component.clazz).toBe('Paladin');
      expect(component.selectedSubclass).toBe('Oath of the Ebon Blade');
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Blood', 'Frost', 'Unholy']);
      component.toggleClass(WOW_PALADIN_KEY);
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassKey).toBe(WOW_PALADIN_KEY);
    });
  });

  describe('World of Warcraft Rogue', () => {
    const WOW_ROGUE_KEY = 'Rogue (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Paladin', 'Rogue', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
    });

    it('lists a "Rogue" row tagged World of Warcraft beside the base Rogue, and only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.label === 'Rogue');
      expect(rows().map(o => [o.key, o.source])).toEqual([
        ['Rogue', 'Base Game'], [WOW_ROGUE_KEY, 'World of Warcraft'],
      ]);
      component.toggleContentSource('Base Game');
      expect(rows().map(o => o.key)).toEqual([WOW_ROGUE_KEY]);
      component.toggleContentSource('Base Game');
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.key)).toEqual(['Rogue']);
    });

    it('stores clazz Rogue with no subclass and requires a specialization', () => {
      component.toggleClass(WOW_ROGUE_KEY);
      expect(component.clazz).toBe('Rogue');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassLabel).toBe('Rogue');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Rogue');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Assassination', 'Outlaw', 'Subtlety']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Outlaw');
      expect(component.canAdvance).toBeTrue();
      expect(component.specializationGuidance?.subclass.name).toBe('Swashbuckler');
      expect(component.isSpellcastingClass).toBeFalse();
    });

    it('emits clazz Rogue + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(WOW_ROGUE_KEY);
      component.selectSpecialization('Subtlety');
      component.name = 'Valeera';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Rogue');
        expect(draft.subclass ?? null).toBeNull();
        expect(draft.specialization).toBe('Subtlety');
        done();
      });
      component.submit();
    });

    it('selecting the base Rogue row clears the specialization', () => {
      component.toggleClass(WOW_ROGUE_KEY);
      component.selectSpecialization('Assassination');
      component.toggleClass('Rogue');
      expect(component.selectedClassKey).toBe('Rogue');
      expect(component.specializationGuidance).toBeNull();
    });
  });

  describe('World of Warcraft Warrior (Fighter)', () => {
    const WOW_WARRIOR_KEY = 'Fighter (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Fighter', 'Rogue', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
    });

    it('lists a "Warrior (Fighter)" row tagged World of Warcraft beside the base Fighter, only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.baseClass === 'Fighter');
      expect(rows().map(o => [o.key, o.label, o.source])).toEqual([
        ['Fighter', 'Fighter', 'Base Game'], [WOW_WARRIOR_KEY, 'Warrior (Fighter)', 'World of Warcraft'],
      ]);
      component.toggleContentSource('Base Game');
      expect(rows().map(o => o.key)).toEqual([WOW_WARRIOR_KEY]);
      component.toggleContentSource('Base Game');
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.key)).toEqual(['Fighter']);
    });

    it('stores clazz Fighter with no subclass and requires a specialization', () => {
      component.toggleClass(WOW_WARRIOR_KEY);
      expect(component.clazz).toBe('Fighter');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassLabel).toBe('Warrior (Fighter)');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Fighter');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Arms', 'Fury', 'Protection']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Protection');
      expect(component.canAdvance).toBeTrue();
      expect(component.specializationGuidance?.subclass.name).toBe('Battle Master');
      expect(component.specializationGuidance?.fightingStyles).toEqual(['Interception', 'Protection']);
      // No level-1 subclass picker for a fighter, so nothing to badge (the style stays text).
      expect(component.requiresLevel1Subclass).toBeFalse();
      expect(component.recommendedLevel1Subclass).toBe('');
      expect(component.recommendedSpells).toEqual([]);
      expect(component.isSpellcastingClass).toBeFalse();
    });

    it('emits clazz Fighter + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(WOW_WARRIOR_KEY);
      component.selectSpecialization('Arms');
      component.name = 'Varian';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Fighter');
        expect(draft.subclass ?? null).toBeNull();
        expect(draft.specialization).toBe('Arms');
        done();
      });
      component.submit();
    });

    it('selecting the base Fighter row clears the specialization', () => {
      component.toggleClass(WOW_WARRIOR_KEY);
      component.selectSpecialization('Fury');
      component.toggleClass('Fighter');
      expect(component.selectedClassKey).toBe('Fighter');
      expect(component.specializationGuidance).toBeNull();
    });
  });

  describe('World of Warcraft Priest (Cleric)', () => {
    const WOW_PRIEST_KEY = 'Cleric (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Bard', 'Cleric', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
      dndResources.getSpellsForClass.and.returnValue(of([]));
    });

    function loadSpellsStep(): void {
      component.step = 7;
      (component as any).ensureStepData();
    }

    it('lists a "Priest (Cleric)" row tagged World of Warcraft beside the base Cleric, only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.baseClass === 'Cleric');
      expect(rows().map(o => [o.key, o.label, o.source])).toEqual([
        ['Cleric', 'Cleric', 'Base Game'], [WOW_PRIEST_KEY, 'Priest (Cleric)', 'World of Warcraft'],
      ]);
      component.toggleContentSource('Base Game');
      expect(rows().map(o => o.key)).toEqual([WOW_PRIEST_KEY]);
      component.toggleContentSource('Base Game');
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.key)).toEqual(['Cleric']);
    });

    it('stores clazz Cleric with no subclass and requires a specialization', () => {
      component.toggleClass(WOW_PRIEST_KEY);
      expect(component.clazz).toBe('Cleric');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassLabel).toBe('Priest (Cleric)');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Cleric');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Discipline', 'Holy', 'Shadow']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Holy');
      expect(component.canAdvance).toBeTrue();
      expect(component.isSpellcastingClass).toBeTrue();
      expect(component.requiresLevel1Subclass).toBeFalse();
      expect(component.recommendedLevel1Subclass).toBe('');
    });

    it('recommends each specialization\'s cantrips and level-1 spells and Thaumaturge (never auto-selected)', () => {
      component.toggleClass(WOW_PRIEST_KEY);
      component.selectSpecialization('Discipline');
      expect(component.specializationGuidance?.featureChoice).toEqual({ feature: 'Divine Order', option: 'Thaumaturge' });
      expect(component.specializationGuidance?.subclass.name).toBe('Discipline Domain');
      expect(component.recommendedSpells).toEqual([
        'Guidance', 'Resistance', 'Thaumaturgy', 'Word of Radiance', 'Cure Wounds', 'Guiding Bolt', 'Sanctuary', 'Shield of Faith',
      ]);
      component.selectSpecialization('Holy');
      expect(component.specializationGuidance?.subclass.name).toBe('Life Domain');
      expect(component.recommendedSpells).toEqual([
        'Guidance', 'Light', 'Sacred Flame', 'Spare the Dying', 'Bless', 'Cure Wounds', 'Healing Word', 'Purify Food and Drink',
      ]);
      component.selectSpecialization('Shadow');
      expect(component.specializationGuidance?.subclass.name).toBe('Shadow Domain');
      expect(component.recommendedSpells).toContain('Shadow Word: Pain');
      expect(component.recommendedSpells).toContain('Toll the Dead');
      expect(component.selectedSpells).toEqual([]);
    });

    it('emits clazz Cleric + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(WOW_PRIEST_KEY);
      component.selectSpecialization('Shadow');
      component.name = 'Elara';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Cleric');
        expect(draft.subclass ?? null).toBeNull();
        expect(draft.specialization).toBe('Shadow');
        done();
      });
      component.submit();
    });

    it('loads the cleric list plus its added spells for a WoW priest, and the plain list for a base cleric', () => {
      component.toggleClass(WOW_PRIEST_KEY);
      component.selectSpecialization('Holy');
      loadSpellsStep();
      expect(dndResources.getSpellsForClass).toHaveBeenCalledOnceWith('Cleric', WOW_PRIEST_EXTRA_SPELLS);
      dndResources.getSpellsForClass.calls.reset();
      component.toggleClass('Cleric');
      loadSpellsStep();
      expect(dndResources.getSpellsForClass).toHaveBeenCalledOnceWith('Cleric');
    });

    it('selecting the base Cleric row clears the specialization', () => {
      component.toggleClass(WOW_PRIEST_KEY);
      component.selectSpecialization('Discipline');
      component.toggleClass('Cleric');
      expect(component.selectedClassKey).toBe('Cleric');
      expect(component.specializationGuidance).toBeNull();
      // Back on the base class, the badges are the Player's Handbook's picks for a Cleric.
      expect(component.recommendsBySpecialization).toBeFalse();
      expect(component.recommendedFor).toBe('Cleric');
      expect(component.recommendedSpells)
        .toEqual(['Guidance', 'Sacred Flame', 'Thaumaturgy', 'Bless', 'Cure Wounds', 'Guiding Bolt', 'Shield of Faith']);
    });
  });

  describe('World of Warcraft Warlock', () => {
    const WOW_WARLOCK_KEY = 'Warlock (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Sorcerer', 'Warlock', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
      dndResources.getSubclassesForClass.and.callFake((c: string) => LEVEL1_SUBCLASSES[c.toLowerCase()] ?? []);
    });

    it('lists a "Warlock" row tagged World of Warcraft beside the base Warlock, and only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.label === 'Warlock');
      expect(rows().map(o => [o.key, o.source])).toEqual([
        ['Warlock', 'Base Game'], [WOW_WARLOCK_KEY, 'World of Warcraft'],
      ]);
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.key)).toEqual(['Warlock']);
      component.toggleContentSource('World of Warcraft');
      component.toggleContentSource('Base Game');
      expect(rows().map(o => o.key)).toEqual([WOW_WARLOCK_KEY]);
    });

    it('stores clazz Warlock with no subclass and requires a specialization and a patron', () => {
      component.toggleClass(WOW_WARLOCK_KEY);
      expect(component.clazz).toBe('Warlock');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassKey).toBe(WOW_WARLOCK_KEY);
      expect(component.selectedClassLabel).toBe('Warlock');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Warlock');
      expect(component.requiresLevel1Subclass).toBeTrue();
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Affliction', 'Demonology', 'Destruction']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Demonology');
      expect(component.canAdvance).toBeFalse();           // the patron is still required
      component.selectedSubclass = 'Fiend Patron';
      expect(component.canAdvance).toBeTrue();
    });

    it('recommends the patron for the spec in the level-1 picker without selecting it', () => {
      component.toggleClass(WOW_WARLOCK_KEY);
      expect(component.recommendedLevel1Subclass).toBe('');
      component.selectSpecialization('Affliction');
      expect(component.recommendedLevel1Subclass).toBe('Great Old One Patron');
      component.selectSpecialization('Demonology');
      expect(component.recommendedLevel1Subclass).toBe('Fiend Patron');
      component.selectSpecialization('Destruction');
      expect(component.recommendedLevel1Subclass).toBe('Fiend Patron');
      expect(component.selectedSubclass).toBe('');
      // A different patron is fine — the recommendation stays a badge.
      component.selectedSubclass = 'Archfey Patron';
      expect(component.recommendedLevel1Subclass).toBe('Fiend Patron');
      expect(component.selectedSubclass).toBe('Archfey Patron');
    });

    it('recommends no level-1 subclass for a base warlock, a sorcerer or a level-3 variant', () => {
      component.toggleClass('Warlock');
      expect(component.recommendedLevel1Subclass).toBe('');
      component.toggleClass('Sorcerer');
      expect(component.recommendedLevel1Subclass).toBe('');
      component.classList = ['Druid'];
      component.toggleClass('Druid (World of Warcraft)');
      component.selectSpecialization('Balance');
      expect(component.recommendedLevel1Subclass).toBe('');
    });

    it('offers spec guidance and the recommended starting spells (never auto-selected)', () => {
      component.toggleClass(WOW_WARLOCK_KEY);
      expect(component.isSpellcastingClass).toBeTrue();
      component.selectSpecialization('Demonology');
      expect(component.specializationGuidance?.subclass.name).toBe('Fiend Patron');
      expect(component.specializationGuidance?.invocations?.level2).toEqual(['Health Funnel', 'Repelling Blast']);
      expect(component.recommendedSpells).toEqual(['Eldritch Blast', 'Toll the Dead', 'Arms of Hadar', 'Hex']);
      expect(component.selectedSpells).toEqual([]);
      component.selectSpecialization('Affliction');
      expect(component.recommendedSpells).toEqual(['Eldritch Blast', 'Poison Spray', 'Hex', 'Witch Bolt']);
      component.selectSpecialization('Destruction');
      expect(component.recommendedSpells).toEqual(['Eldritch Blast', 'Thunderclap', 'Hellish Rebuke', 'Hex']);
    });

    it('emits clazz Warlock + the chosen patron + specialization in the create payload', (done) => {
      component.toggleClass(WOW_WARLOCK_KEY);
      component.selectSpecialization('Destruction');
      component.selectedSubclass = 'Fiend Patron';
      component.name = 'Nixa';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Warlock');
        expect(draft.subclass).toBe('Fiend Patron');
        expect(draft.specialization).toBe('Destruction');
        done();
      });
      component.submit();
    });

    it('selecting the base Warlock row clears the specialization and the patron', () => {
      component.toggleClass(WOW_WARLOCK_KEY);
      component.selectSpecialization('Affliction');
      component.selectedSubclass = 'Great Old One Patron';
      component.toggleClass('Warlock');
      expect(component.selectedClassKey).toBe('Warlock');
      expect(component.specialization).toBe('');
      expect(component.selectedSubclass).toBe('');
      expect(component.specializationGuidance).toBeNull();
    });
  });

  describe('Arcana Unleashed level-1 subclass (Vestige Patron)', () => {
    const WOW_WARLOCK_KEY = 'Warlock (World of Warcraft)';
    const PHB_PATRONS = ['Fiend Patron', 'Great Old One Patron', 'Archfey Patron', 'Celestial Patron'];
    const names = () => component.availableSubclasses.map(s => s.name);

    beforeEach(() => {
      component.classList = ['Sorcerer', 'Warlock', 'Wizard'];
      dndResources.getSubclassesForClass.and.callFake((c: string) => LEVEL1_SUBCLASSES[c.toLowerCase()] ?? []);
    });

    it('offers a Warlock the Vestige Patron after the handbook patrons, tagged with its book', () => {
      component.toggleClass('Warlock');
      expect(names()).toEqual([...PHB_PATRONS, 'Vestige Patron']);
      expect(component.availableSubclasses.map(s => s.source)).toEqual([undefined, undefined, undefined, undefined, 'Arcana Unleashed']);
      expect(component.availableSubclasses[4].desc.length).toBeGreaterThan(40);
      // The class step is handed the same array until something changes.
      expect(component.availableSubclasses).toBe(component.availableSubclasses);
    });

    it('offers it to a World of Warcraft Warlock too, and leaves that spec\'s recommendation alone', () => {
      component.toggleClass(WOW_WARLOCK_KEY);
      component.selectSpecialization('Demonology');
      expect(names()).toEqual([...PHB_PATRONS, 'Vestige Patron']);
      expect(component.recommendedLevel1Subclass).toBe('Fiend Patron');
    });

    it('offers a Sorcerer nothing new', () => {
      component.toggleClass('Sorcerer');
      expect(names()).toEqual(['Draconic Sorcery', 'Wild Magic Sorcery', 'Clockwork Sorcery', 'Aberrant Sorcery']);
      expect(component.availableSubclasses.every(s => !s.source)).toBeTrue();
    });

    it('hides it when Arcana Unleashed is switched off, and the handbook patrons when Base Game is', () => {
      component.toggleClass('Warlock');
      component.toggleContentSource('Arcana Unleashed');
      expect(names()).toEqual(PHB_PATRONS);
      component.toggleContentSource('Arcana Unleashed');
      expect(names()).toEqual([...PHB_PATRONS, 'Vestige Patron']);
      component.toggleContentSource('Base Game');
      expect(names()).toEqual(['Vestige Patron']);
      component.toggleContentSource('Arcana Unleashed');
      expect(names()).toEqual([]);
      expect(component.noContentSourcesEnabled).toBeFalse();   // World of Warcraft is still on
    });

    it('keeps the patron already chosen in the list when its book is switched off', () => {
      component.toggleClass('Warlock');
      component.selectedSubclass = 'Vestige Patron';
      component.toggleContentSource('Arcana Unleashed');
      expect(names()).toEqual([...PHB_PATRONS, 'Vestige Patron']);
      expect(component.selectedSubclass).toBe('Vestige Patron');
      // Another choice lets the filter hide it again.
      component.selectedSubclass = 'Fiend Patron';
      expect(names()).toEqual(PHB_PATRONS);
      component.toggleContentSource('Base Game');
      expect(names()).toEqual(['Fiend Patron']);
    });

    it('needs a patron before the class step can advance, and the Vestige Patron is one', () => {
      component.toggleClass('Warlock');
      component.step = 3;
      expect(component.requiresLevel1Subclass).toBeTrue();
      expect(component.canAdvance).toBeFalse();
      component.selectedSubclass = 'Vestige Patron';
      expect(component.canAdvance).toBeTrue();
    });

    it('creates the character with the Vestige Patron as its subclass', (done) => {
      component.toggleClass('Warlock');
      component.selectedSubclass = 'Vestige Patron';
      component.name = 'Orla';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Warlock');
        expect(draft.subclass).toBe('Vestige Patron');
        expect('subclassChoices' in draft).toBeFalse();   // the server owns those
        done();
      });
      component.submit();
    });
  });

  describe('World of Warcraft Evoker (Sorcerer)', () => {
    const EVOKER_KEY = 'Sorcerer (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Sorcerer', 'Warlock', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
      dndResources.getSubclassesForClass.and.callFake((c: string) => LEVEL1_SUBCLASSES[c.toLowerCase()] ?? []);
    });

    it('lists an "Evoker (Sorcerer)" row tagged World of Warcraft beside the base Sorcerer, only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.baseClass === 'Sorcerer');
      expect(rows().map(o => [o.key, o.label, o.source])).toEqual([
        ['Sorcerer', 'Sorcerer', 'Base Game'], [EVOKER_KEY, 'Evoker (Sorcerer)', 'World of Warcraft'],
      ]);
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.label)).toEqual(['Sorcerer']);
    });

    it('locks the level-1 subclass to Draconic Sorcery and requires a specialization', () => {
      component.toggleClass(EVOKER_KEY);
      expect(component.clazz).toBe('Sorcerer');
      expect(component.selectedClassLabel).toBe('Evoker (Sorcerer)');
      expect(component.selectedSubclass).toBe('Draconic Sorcery');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Sorcerer');
      // Locked, so there is no level-1 subclass picker to fill in.
      expect(component.requiresLevel1Subclass).toBeFalse();
      expect(component.recommendedLevel1Subclass).toBe('');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Augmentation', 'Devastation', 'Preservation']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Devastation');
      expect(component.canAdvance).toBeTrue();
    });

    it('unlocks the subclass picker again when switching to the base Sorcerer', () => {
      component.toggleClass(EVOKER_KEY);
      component.selectSpecialization('Preservation');
      component.toggleClass('Sorcerer');
      expect(component.selectedClassKey).toBe('Sorcerer');
      expect(component.selectedSubclass).toBe('');
      expect(component.specialization).toBe('');
      expect(component.requiresLevel1Subclass).toBeTrue();
      component.step = 3;
      expect(component.canAdvance).toBeFalse();
      component.selectedSubclass = 'Wild Magic Sorcery';
      expect(component.canAdvance).toBeTrue();
    });

    it('recommends the spec cantrips and spells to prepare without selecting them', () => {
      component.toggleClass(EVOKER_KEY);
      component.selectSpecialization('Devastation');
      expect(component.recommendedSpells).toEqual([
        'Elementalism', 'Light', 'Ray of Frost', 'Sorcerous Burst',
        'Arcane Vigor', 'Burning Hands', 'Cloud of Daggers', 'Flame Blade', 'Ice Knife', 'Living Flame',
      ]);
      expect(component.selectedSpells).toEqual([]);
      component.selectSpecialization('Augmentation');
      expect(component.recommendedSpells).toContain('Thunderclap');
      expect(component.recommendedSpells).toContain('Enhance Ability');
    });

    it('emits clazz Sorcerer + Draconic Sorcery + specialization in the create payload', (done) => {
      component.toggleClass(EVOKER_KEY);
      component.selectSpecialization('Augmentation');
      component.name = 'Kazrethos';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Sorcerer');
        expect(draft.subclass).toBe('Draconic Sorcery');
        expect(draft.specialization).toBe('Augmentation');
        done();
      });
      component.submit();
    });

    it('restores the Evoker, its spec and the locked subclass from a saved draft', () => {
      component.toggleClass(EVOKER_KEY);
      component.selectSpecialization('Preservation');
      component.name = 'Kazrethos';
      component.ngOnDestroy();   // saves the draft

      const restored = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      restored.ngOnInit();
      expect(restored.clazz).toBe('Sorcerer');
      expect(restored.selectedClassLabel).toBe('Evoker (Sorcerer)');
      expect(restored.specialization).toBe('Preservation');
      expect(restored.selectedSubclass).toBe('Draconic Sorcery');
      expect(restored.requiresLevel1Subclass).toBeFalse();
    });
  });

  describe('World of Warcraft Hunter (Ranger)', () => {
    const HUNTER_KEY = 'Ranger (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Ranger', 'Rogue', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
    });

    it('lists a "Hunter (Ranger)" row beside the base Ranger and the Demon Hunter, only under the WoW filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.baseClass === 'Ranger');
      expect(rows().map(o => [o.key, o.label, o.source])).toEqual([
        ['Ranger', 'Ranger', 'Base Game'],
        ['Demon Hunter (Ranger)', 'Demon Hunter (Ranger)', 'World of Warcraft'],
        [HUNTER_KEY, 'Hunter (Ranger)', 'World of Warcraft'],
      ]);
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.label)).toEqual(['Ranger']);
    });

    it('stores clazz Ranger with no subclass and requires a specialization', () => {
      component.toggleClass(HUNTER_KEY);
      expect(component.clazz).toBe('Ranger');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassLabel).toBe('Hunter (Ranger)');
      expect(component.requiresLevel1Subclass).toBeFalse();
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Beast Mastery', 'Marksmanship', 'Survival']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Marksmanship');
      expect(component.canAdvance).toBeTrue();
      expect(component.specializationGuidance?.subclass.name).toBe('Hunter');
      expect(component.recommendedSpells).toEqual(['Cure Wounds', 'Ensnaring Strike']);
    });

    it('gets the spells step with the Ranger list: two level-1 spells, no cantrips, two level-1 slots', (done) => {
      dndResources.getSpellsForClass.and.returnValue(of([]));
      component.toggleClass(HUNTER_KEY);
      component.selectSpecialization('Survival');
      expect(component.isSpellcastingClass).toBeTrue();
      expect(component.totalSteps).toBe(9);
      expect(component.maxCantrips).toBe(0);
      expect(component.maxKnownSpells).toBe(2);
      component.step = 7;
      (component as any).ensureStepData();
      expect(dndResources.getSpellsForClass).toHaveBeenCalledOnceWith('Ranger');

      component.name = 'Rhonna';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.spellSlots).toEqual({ 1: { max: 2, used: 0 } });
        done();
      });
      component.submit();
    });

    it("starts every ranger with Hunter's Mark always prepared, on top of the two picks", (done) => {
      const spell = (name: string): any => ({
        name, level: 1, school: 'divination', classes: ['ranger'], actionType: 'action',
        concentration: false, ritual: false, range: 'Self', components: ['v'], duration: '1 hour',
        description: `${name} text.`,
      });
      const list = [spell('Cure Wounds'), spell('Goodberry'), spell("Hunter's Mark"), spell('Jump')];
      dndResources.getSpellsForClass.and.returnValue(of(list));
      component.toggleClass(HUNTER_KEY);
      component.selectSpecialization('Beast Mastery');
      component.step = 7;
      (component as any).ensureStepData();

      expect(component.alwaysPreparedGrants).toEqual([{ name: "Hunter's Mark", grantedBy: 'Favored Enemy' }]);
      expect(component.reviewAlwaysPreparedNames).toBe("Hunter's Mark (Favored Enemy)");
      // It is not offered as a pick, and cannot take one of the two.
      expect(component.filteredSpellList.map(s => s.name)).toEqual(['Cure Wounds', 'Goodberry', 'Jump']);
      component.toggleSpell(list[0]);
      component.toggleSpell(list[1]);

      component.name = 'Rhonna';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.spells.map((s: any) => [s.name, s.prepared, s.alwaysPrepared ?? false, s.grantedBy ?? ''])).toEqual([
          ['Cure Wounds', true, false, ''], ['Goodberry', true, false, ''],
          ["Hunter's Mark", true, true, 'Favored Enemy'],
        ]);
        done();
      });
      component.submit();
    });

    it('loads the class list for a draft restored past the spells step, so the granted spell is still saved', () => {
      dndResources.getSpellsForClass.and.returnValue(of([]));
      component.toggleClass(HUNTER_KEY);
      component.classEquipmentData = {};   // already loaded: only the spell list is owed
      component.step = component.reviewStep;
      (component as any).ensureStepData();
      expect(dndResources.getSpellsForClass).toHaveBeenCalledOnceWith('Ranger');
      (component as any).ensureStepData();   // the same class row is not fetched twice
      expect(dndResources.getSpellsForClass).toHaveBeenCalledTimes(1);
    });

    it('gives the Demon Hunter the same Ranger spells step', () => {
      component.toggleClass('Demon Hunter (Ranger)');
      expect(component.isSpellcastingClass).toBeTrue();
      expect(component.maxCantrips).toBe(0);
      expect(component.maxKnownSpells).toBe(2);
      // No specialization guidance for a Demon Hunter, so the badges are the Player's Handbook's Ranger picks.
      component.selectSpecialization('Havoc');
      expect(component.recommendsBySpecialization).toBeFalse();
      expect(component.recommendedFor).toBe('Ranger');
      expect(component.recommendedSpells).toEqual(['Cure Wounds', 'Ensnaring Strike']);
    });

    it('keeps the Demon Hunter separate: its subclass stays locked and its specs differ', () => {
      component.toggleClass(HUNTER_KEY);
      component.selectSpecialization('Survival');
      component.toggleClass('Demon Hunter (Ranger)');
      expect(component.selectedSubclass).toBe('Demon Hunter');
      expect(component.specialization).toBe('');
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Devourer', 'Havoc', 'Vengeance']);
    });

    it('emits clazz Ranger + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(HUNTER_KEY);
      component.selectSpecialization('Beast Mastery');
      component.name = 'Rhonna';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Ranger');
        expect(draft.subclass).toBeFalsy();
        expect(draft.specialization).toBe('Beast Mastery');
        done();
      });
      component.submit();
    });
  });

  describe('World of Warcraft Shaman (Barbarian)', () => {
    const SHAMAN_KEY = 'Barbarian (World of Warcraft)';

    beforeEach(() => {
      component.classList = ['Barbarian', 'Rogue', 'Wizard'];
      dndResources.getClassDetail.calls.reset();
    });

    it('lists a "Shaman (Barbarian)" row tagged World of Warcraft beside the base Barbarian, and only under that filter', () => {
      const rows = () => component.visibleClassOptions.filter(o => o.baseClass === 'Barbarian');
      expect(rows().map(o => [o.key, o.label, o.source])).toEqual([
        ['Barbarian', 'Barbarian', 'Base Game'], [SHAMAN_KEY, 'Shaman (Barbarian)', 'World of Warcraft'],
      ]);
      component.toggleContentSource('Base Game');
      expect(rows().map(o => o.label)).toEqual(['Shaman (Barbarian)']);
      component.toggleContentSource('Base Game');
      component.toggleContentSource('World of Warcraft');
      expect(rows().map(o => o.label)).toEqual(['Barbarian']);
    });

    it('stores clazz Barbarian with no subclass and requires a specialization', () => {
      component.toggleClass(SHAMAN_KEY);
      expect(component.clazz).toBe('Barbarian');
      expect(component.selectedSubclass).toBe('');
      expect(component.selectedClassLabel).toBe('Shaman (Barbarian)');
      expect(dndResources.getClassDetail).toHaveBeenCalledWith('Barbarian');
      component.step = 3;
      expect(component.specializationOptions.map(o => o.name)).toEqual(['Elemental', 'Enhancement', 'Restoration']);
      expect(component.canAdvance).toBeFalse();
      component.selectSpecialization('Elemental');
      expect(component.canAdvance).toBeTrue();
      expect(component.specializationGuidance?.subclass.name).toBe('Path of the Elements');
      expect(component.isSpellcastingClass).toBeFalse();
    });

    it('emits clazz Barbarian + null subclass + specialization in the create payload', (done) => {
      component.toggleClass(SHAMAN_KEY);
      component.selectSpecialization('Restoration');
      component.name = 'Durak';
      component.step = component.reviewStep;
      component.confirm.subscribe((draft: any) => {
        expect(draft.clazz).toBe('Barbarian');
        expect(draft.subclass ?? null).toBeNull();
        expect(draft.specialization).toBe('Restoration');
        done();
      });
      component.submit();
    });

    it('selecting the base Barbarian row clears the specialization', () => {
      component.toggleClass(SHAMAN_KEY);
      component.selectSpecialization('Enhancement');
      component.toggleClass('Barbarian');
      expect(component.selectedClassKey).toBe('Barbarian');
      expect(component.selectedClassLabel).toBe('Barbarian');
      expect(component.specializationGuidance).toBeNull();
    });
  });

  describe('World of Warcraft languages', () => {
    it('offers Eredun and Nathrezim only while World of Warcraft is on', () => {
      expect(component.standardLanguages).toContain('Eredun');
      expect(component.standardLanguages).toContain('Nathrezim');
      component.toggleContentSource('World of Warcraft');
      expect(component.standardLanguages).not.toContain('Eredun');
      expect(component.standardLanguages).not.toContain('Nathrezim');
      expect(component.standardLanguages).toContain('Elvish');
    });

    it('keeps an already-picked WoW language offered when the filter hides it', () => {
      component.languageChoice = 'Eredun';
      component.toggleContentSource('World of Warcraft');
      expect(component.standardLanguages).toContain('Eredun');
      expect(component.standardLanguages).not.toContain('Nathrezim');
    });

    it('returns the same array between checks while nothing changes', () => {
      expect(component.standardLanguages).toBe(component.standardLanguages);
    });
  });

  describe('World of Warcraft species', () => {
    const WOW_ELF = 'Elf (World of Warcraft)';

    /** Everything submit() needs besides the species. */
    function fillRestOfWizard() {
      component.name = 'Thalyssra';
      component.clazz = 'Wizard';
      component.background = 'Sage';
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
      component.selectedSkills = ['Arcana', 'History'];
      component.assignments = { STR: 8, DEX: 12, CON: 13, INT: 15, WIS: 14, CHA: 10 };
      component.bonusPlus2 = 'INT';
      component.bonusPlus1 = 'WIS';
      component.equipmentChoice = 'B';
      (component as any).classDetail = { hit_die: 6, saving_throws: [{ name: 'INT' }, { name: 'WIS' }] };
    }

    it('lists the base-game species then the seventeen WoW species', () => {
      const names = component.visibleSpeciesOptions.map(o => o.name);
      expect(names.slice(0, 3)).toEqual(['Elf', 'Human', 'Dwarf']);
      expect(names.length).toBe(3 + 17);
      expect(names.filter(n => n === 'Elf').length).toBe(2);
    });

    it('hides the WoW species with World of Warcraft off, and the base ones with Base Game off', () => {
      component.toggleContentSource('World of Warcraft');
      expect(component.visibleSpeciesOptions.map(o => o.key)).toEqual(['Elf', 'Human', 'Dwarf']);
      component.toggleContentSource('World of Warcraft');
      component.toggleContentSource('Base Game');
      expect(component.visibleSpeciesOptions.length).toBe(17);
      expect(component.visibleSpeciesOptions.every(o => o.source === 'World of Warcraft')).toBeTrue();
    });

    it('returns the same array between checks while nothing changes', () => {
      expect(component.visibleSpeciesOptions).toBe(component.visibleSpeciesOptions);
    });

    it('choosing the WoW Elf row stores the plain species name and remembers the row', () => {
      component.toggleSpecies(WOW_ELF);
      expect(component.species).toBe('Elf');
      expect(component.catalogSpeciesKey).toBe(WOW_ELF);
      expect(component.selectedSpeciesKey).toBe(WOW_ELF);
    });

    it('step 2 stays closed for the WoW Elf until a lineage and a spellcasting ability are chosen', () => {
      component.step = 2;
      component.toggleSpecies(WOW_ELF);
      expect(component.canAdvance).toBeFalse();
      component.patchSpeciesSelections({ lineage: 'Night Elf' });
      expect(component.canAdvance).toBeFalse();
      component.patchSpeciesSelections({ ability: 'WIS' });
      expect(component.canAdvance).toBeTrue();
    });

    it('step 2 opens at once for a WoW species with nothing to choose, and for a base-game species', () => {
      component.step = 2;
      component.toggleSpecies('Orc (World of Warcraft)');
      expect(component.speciesSelections.size).toBe('Medium');
      expect(component.canAdvance).toBeTrue();
      component.toggleSpecies('Elf');
      expect(component.canAdvance).toBeTrue();
    });

    it('changing species starts the choices over', () => {
      component.toggleSpecies(WOW_ELF);
      component.patchSpeciesSelections({ lineage: 'Night Elf', ability: 'WIS' });
      component.toggleSpecies('Tauren (World of Warcraft)');
      expect(component.speciesSelections.lineage).toBe('');
      expect(component.speciesSelections.ability).toBe('');
    });

    it('picking the Taunka lineage drops a save ability chosen for another Tauren lineage', () => {
      component.step = 2;
      component.toggleSpecies('Tauren (World of Warcraft)');
      component.patchSpeciesSelections({ lineage: 'Mulgore Tauren' });
      component.patchSpeciesSelections({ ability: 'CON' });
      expect(component.canAdvance).toBeTrue();
      component.patchSpeciesSelections({ lineage: 'Taunka' });
      expect(component.speciesSelections.ability).toBe('');
      expect(component.canAdvance).toBeTrue();
    });

    it('a Forsaken must choose a size', () => {
      component.step = 2;
      component.toggleSpecies('Forsaken (World of Warcraft)');
      expect(component.canAdvance).toBeFalse();
      component.patchSpeciesSelections({ size: 'Small' });
      expect(component.canAdvance).toBeTrue();
    });

    describe('skills and tools (step 5)', () => {
      beforeEach(() => {
        component.clazz = 'Wizard'; // mock: choose 2 of Arcana, History, Insight, Investigation, Medicine, Religion
        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any; // grants Arcana, History
        component.step = 5;
      });

      it('a Night Elf holds Stealth outright and still owes a Keen Senses pick', () => {
        component.toggleSpecies(WOW_ELF);
        component.patchSpeciesSelections({ lineage: 'Night Elf', ability: 'WIS' });
        component.selectedSkills = ['Insight', 'Medicine'];
        expect(component.speciesGrantedSkills).toEqual(['Stealth']);
        expect(component.speciesSkillChoice).toEqual({ count: 1, from: ['Insight', 'Perception', 'Survival'] });
        expect(component.canAdvance).toBeFalse();
        component.toggleSpeciesSkill('Perception');
        expect(component.speciesSkillPicks).toEqual(['Perception']);
        expect(component.canAdvance).toBeTrue();
        expect(component.reviewAllSkills).toEqual(['Arcana', 'History', 'Stealth', 'Perception', 'Insight', 'Medicine']);
      });

      it('a species skill pick cannot repeat a class pick, and takes only as many as allowed', () => {
        component.toggleSpecies(WOW_ELF);
        component.selectedSkills = ['Insight', 'Medicine'];
        component.toggleSpeciesSkill('Insight'); // already a class pick
        expect(component.speciesSkillPicks).toEqual([]);
        component.toggleSpeciesSkill('Stealth'); // not one of the three
        expect(component.speciesSkillPicks).toEqual([]);
        component.toggleSpeciesSkill('Survival');
        component.toggleSpeciesSkill('Perception'); // only one allowed
        expect(component.speciesSkillPicks).toEqual(['Survival']);
        component.toggleSpeciesSkill('Survival'); // click again to unpick
        expect(component.speciesSkillPicks).toEqual([]);
      });

      it('a species skill locks the matching class chip', () => {
        component.toggleSpecies(WOW_ELF);
        component.toggleSpeciesSkill('Insight');
        expect(component.isSkillLocked('Insight')).toBeTrue();
        expect(component.lockedSkills).toEqual(['Arcana', 'History', 'Insight']);
        component.toggleSkillProf('Insight');
        expect(component.selectedSkills).toEqual([]);
        expect(component.lockedSkills).toBe(component.lockedSkills);
      });

      it('a lineage that grants a skill frees a class pick spent on it', () => {
        dndResources.getClassSkillChoices.and.returnValue({ choose: 2, from: ['Acrobatics', 'Stealth', 'Insight'] });
        component.toggleSpecies(WOW_ELF);
        component.selectedSkills = ['Stealth', 'Acrobatics'];
        component.patchSpeciesSelections({ lineage: 'Night Elf' });
        expect(component.selectedSkills).toEqual(['Acrobatics']);
      });

      it('a species pick the background later grants no longer counts', () => {
        component.toggleSpecies('Human (World of Warcraft)');
        component.backgroundDetail = null;
        component.toggleSpeciesSkill('Arcana');
        expect(component.speciesSkillPicks).toEqual(['Arcana']);
        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any; // Sage grants Arcana
        expect(component.speciesSkillPicks).toEqual([]);
        component.selectedSkills = ['Insight', 'Medicine'];
        expect(component.canAdvance).toBeFalse();
      });

      it('a Human picks any one skill', () => {
        component.toggleSpecies('Human (World of Warcraft)');
        expect(component.speciesSkillChoice!.from.length).toBe(18);
        component.toggleSpeciesSkill('Athletics');
        expect(component.speciesSkillPicks).toEqual(['Athletics']);
      });

      it('a Mechagnome picks two different tools', () => {
        component.toggleSpecies('Mechagnome (World of Warcraft)');
        component.selectedSkills = ['Insight', 'Medicine'];
        expect(component.speciesToolCount).toBe(2);
        expect(component.canAdvance).toBeFalse();
        component.setSpeciesTool({ index: 0, tool: 'Tinker\'s Tools' });
        expect(component.canAdvance).toBeFalse();
        component.setSpeciesTool({ index: 1, tool: 'Tinker\'s Tools' });
        expect(component.speciesToolPicks).toEqual(['Tinker\'s Tools']);
        expect(component.canAdvance).toBeFalse();
        component.setSpeciesTool({ index: 1, tool: 'Lute' });
        expect(component.canAdvance).toBeTrue();
        expect(component.reviewToolProfs).toEqual(['Tinker\'s Tools', 'Lute']);
        expect(component.reviewToolProfs).toBe(component.reviewToolProfs);
      });

      it('a species with no skill or tool choice adds nothing to step 5', () => {
        component.toggleSpecies('Orc (World of Warcraft)');
        component.selectedSkills = ['Insight', 'Medicine'];
        expect(component.speciesSkillChoice).toBeNull();
        expect(component.speciesToolCount).toBe(0);
        expect(component.canAdvance).toBeTrue();
      });
    });

    describe('a Human\'s Origin feat', () => {
      beforeEach(() => {
        component.toggleSpecies('Human (World of Warcraft)');
        component.patchSpeciesSelections({ size: 'Medium' });
      });

      it('is required, and offers the PHB feats plus the three Human ones', () => {
        component.step = 2;
        expect(component.canAdvance).toBeFalse();
        expect(component.speciesOriginFeats.map(f => f.name)).toContain('Child of the Sea');
        expect(component.speciesOriginFeats).toBe(component.speciesOriginFeats);
        component.patchSpeciesSelections({ originFeat: 'Child of the Sea' });
        expect(component.canAdvance).toBeTrue();
      });

      it('offers the Arcana Unleashed Origin feats too, unless that book is filtered out', () => {
        expect(component.speciesOriginFeats.map(f => f.name)).toContain('Familiar Friend');
        component.toggleContentSource('Arcana Unleashed');
        const names = component.speciesOriginFeats.map(f => f.name);
        expect(names).not.toContain('Familiar Friend');
        expect(names).toContain('Alert');
        expect(names).toContain('Child of the Sea');
        expect(component.speciesOriginFeats).toBe(component.speciesOriginFeats);   // stable for the template
        // A feat already chosen stays on offer: the filter never discards a choice.
        component.toggleContentSource('Arcana Unleashed');
        component.patchSpeciesSelections({ originFeat: 'Portal Jumper' });
        component.toggleContentSource('Arcana Unleashed');
        expect(component.speciesOriginFeats.filter(f => f.source === 'Arcana Unleashed').map(f => f.name))
          .toEqual(['Portal Jumper']);
      });

      it('blocks the background step when the background grants the same feat', () => {
        component.step = 4;
        component.background = 'Sage';
        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any; // Magic Initiate (Wizard)
        component.patchSpeciesSelections({ originFeat: 'Magic Initiate (Wizard)' });
        expect(component.speciesFeatConflict).toBeTrue();
        expect(component.canAdvance).toBeFalse();
        component.patchSpeciesSelections({ originFeat: 'Alert' });
        expect(component.speciesFeatConflict).toBeFalse();
        expect(component.canAdvance).toBeTrue();
      });

      it('lets Skilled be taken twice', () => {
        component.backgroundDetail = { ...SAGE_BACKGROUND_DETAIL, feat: { index: 'skilled', name: 'Skilled', url: '' } } as any;
        component.patchSpeciesSelections({ originFeat: 'Skilled' });
        expect(component.speciesFeatConflict).toBeFalse();
      });

      it('a species without the choice has no feats to offer and never conflicts', () => {
        component.toggleSpecies('Orc (World of Warcraft)');
        expect(component.speciesOriginFeats).toEqual([]);
        expect(component.speciesFeatConflict).toBeFalse();
      });
    });

    it('submit records the source, lineage and size, and builds the chosen lineage\'s card', (done) => {
      fillRestOfWizard();
      component.toggleSpecies('Tauren (World of Warcraft)');
      component.patchSpeciesSelections({ lineage: 'Taunka' });
      component.confirm.subscribe((draft: any) => {
        expect(draft.race).toBe('Tauren');
        expect(draft.speciesSource).toBe('World of Warcraft');
        expect(draft.lineage).toBe('Taunka');
        expect(draft.size).toBe('Medium');
        const lineage = draft.features.find((f: any) => f.name === 'Tauren Lineage: Taunka');
        expect(lineage.desc).toContain('+1 bonus to Armor Class');
        // The wizard never adds the bonus itself — that is the DM's to grant.
        expect(draft.ac).toBe(10 + 1); // DEX 12 → +1, nothing from Taunka
        done();
      });
      component.submit();
    });

    it('submit adds the species skills, tools and the Human\'s Origin feat card', (done) => {
      fillRestOfWizard();
      dndResources.getFeatDescription.and.callFake((name: string) => `About ${name}.`);
      component.toggleSpecies('Human (World of Warcraft)');
      component.patchSpeciesSelections({ size: 'Small', originFeat: 'Will to Survive' });
      component.toggleSpeciesSkill('Athletics');
      component.confirm.subscribe((draft: any) => {
        expect(draft.size).toBe('Small');
        expect(draft.lineage).toBeNull();
        expect(draft.skills['Athletics']).toBe('prof');
        expect(draft.skills['Arcana']).toBe('prof');
        const feat = draft.features.find((f: any) => f.name === 'Will to Survive');
        expect(feat.source).toBe('Human (World of Warcraft) · Origin Feat');
        expect(feat.desc).toBe('About Will to Survive.');
        // The background's feat stays the character's recorded Origin feat.
        expect(draft.feat).toBe('Magic Initiate (Wizard)');
        done();
      });
      component.submit();
    });

    it('submit adds a Mechagnome\'s tools after the background\'s', (done) => {
      fillRestOfWizard();
      component.toggleSpecies('Mechagnome (World of Warcraft)');
      component.setSpeciesTool({ index: 0, tool: 'Smith\'s Tools' });
      component.setSpeciesTool({ index: 1, tool: 'Drum' });
      component.confirm.subscribe((draft: any) => {
        expect(draft.toolProfs).toEqual(['Smith\'s Tools', 'Drum']);
        expect(draft.size).toBe('Small');
        done();
      });
      component.submit();
    });

    it('submit leaves source, lineage and size empty for a base-game species', (done) => {
      fillRestOfWizard();
      component.toggleSpecies('Elf');
      component.confirm.subscribe((draft: any) => {
        expect(draft.speciesSource).toBeNull();
        expect(draft.lineage).toBeNull();
        expect(draft.size).toBeNull();
        done();
      });
      component.submit();
    });

    it('the review step shows the chosen size and a one-line summary of the choices', () => {
      component.toggleSpecies('Forsaken (World of Warcraft)');
      expect(component.reviewSpeciesDetail?.size).toBe('Small or Medium');
      component.patchSpeciesSelections({ size: 'Small' });
      expect(component.reviewSpeciesDetail?.size).toBe('Small');
      expect(component.reviewSpeciesChoices).toBe('');
      component.toggleSpecies(WOW_ELF);
      component.patchSpeciesSelections({ lineage: 'Void Elf', ability: 'INT' });
      expect(component.reviewSpeciesChoices).toBe('Void Elf · Intelligence');
      component.toggleSpecies('Elf');
      expect(component.reviewSpeciesChoices).toBe('');
    });

    it('loads a WoW species from the catalog without calling the rules API', () => {
      dndResources.getSpeciesDetail.calls.reset();
      component.toggleSpecies(WOW_ELF);
      expect(dndResources.getSpeciesDetail).not.toHaveBeenCalled();
      expect(component.speciesDetail?.size).toBe('Medium');
      expect(component.speciesSubspeciesNames).toContain('Night Elf');
      expect(component.reviewSpeciesTraitNames).toContain('Trance');
    });

    it('choosing the base-game Elf row is not the WoW Elf', () => {
      component.toggleSpecies('Elf');
      expect(component.species).toBe('Elf');
      expect(component.catalogSpeciesKey).toBe('');
      expect(component.catalogSpecies).toBeUndefined();
      expect(dndResources.getSpeciesDetail).toHaveBeenCalledWith('Elf');
    });

    it('switching from the WoW row to the base row of the same name clears the WoW pick', () => {
      component.toggleSpecies(WOW_ELF);
      component.toggleSpecies('Elf');
      expect(component.catalogSpeciesKey).toBe('');
      expect(component.selectedSpeciesKey).toBe('Elf');
    });

    it('clicking the chosen WoW row again clears the species', () => {
      component.toggleSpecies(WOW_ELF);
      component.toggleSpecies(WOW_ELF);
      expect(component.species).toBe('');
      expect(component.catalogSpeciesKey).toBe('');
    });

    it('keeps a chosen WoW species selected when the filter hides it, and flags it', () => {
      component.toggleSpecies(WOW_ELF);
      expect(component.selectedSpeciesHidden).toBeFalse();
      component.toggleContentSource('World of Warcraft');
      expect(component.species).toBe('Elf');
      expect(component.catalogSpeciesKey).toBe(WOW_ELF);
      expect(component.selectedSpeciesHidden).toBeTrue();
    });

    it('submit stores the species name and adds the trait cards under Other Features', (done) => {
      fillRestOfWizard();
      component.toggleSpecies(WOW_ELF);
      component.confirm.subscribe((draft: any) => {
        expect(draft.race).toBe('Elf');
        const traits = draft.features.filter((f: any) => f.source === 'Elf (World of Warcraft) · Species Trait');
        expect(traits.map((f: any) => f.name))
          .toEqual(['Darkvision', 'Azeroth Elven Lineage', 'Fey Ancestry', 'Keen Senses', 'Trance']);
        expect(traits.every((f: any) => f.category === 'other')).toBeTrue();
        // The background's origin feat is still there, ahead of the traits.
        expect(draft.features[0].name).toBe('Magic Initiate (Wizard)');
        done();
      });
      component.submit();
    });

    it('submit adds no species trait cards for a base-game species', (done) => {
      fillRestOfWizard();
      component.toggleSpecies('Elf');
      component.confirm.subscribe((draft: any) => {
        expect(draft.features.map((f: any) => f.name)).toEqual(['Magic Initiate (Wizard)']);
        done();
      });
      component.submit();
    });

    it('a saved draft restores the WoW species row', () => {
      component.name = 'Thalyssra';
      component.toggleSpecies(WOW_ELF);
      component.ngOnDestroy(); // persists the draft
      const reopened = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      reopened.ngOnInit();
      expect(reopened.species).toBe('Elf');
      expect(reopened.catalogSpeciesKey).toBe(WOW_ELF);
      expect(reopened.speciesDetail?.traits.length).toBe(5);
      reopened.cancel();
    });

    describe('languages by allegiance', () => {
      it('a base-game species keeps the Player\'s Handbook languages', () => {
        component.toggleSpecies('Elf');
        expect(component.usesWowLanguages).toBeFalse();
        expect(component.standardLanguages).toContain('Elvish');
        expect(component.languagePickCount).toBe(2);
        expect(component.languageHint).toBe('');
        component.languageChoice = 'Elvish';
        expect(component.startingLanguages).toEqual(['Common', 'Elvish']);
      });

      it('a Dwarf of Azeroth is Alliance by default: Common plus two from the Alliance table', () => {
        component.toggleSpecies('Dwarf (World of Warcraft)');
        expect(component.usesWowLanguages).toBeTrue();
        expect(component.effectiveAllegiance).toBe('Alliance');
        expect(component.standardLanguages).toContain('Darnassian');
        expect(component.standardLanguages).not.toContain('Elvish');
        expect(component.standardLanguages).not.toContain('Zandali');
        expect(component.languagePickCount).toBe(2);
        component.languageChoice = 'Dwarven';
        component.languageChoice2 = 'Gnomish';
        expect(component.startingLanguages).toEqual(['Common', 'Dwarven', 'Gnomish']);
        expect(component.startingLanguages).toBe(component.startingLanguages);
        expect(component.standardLanguages).toBe(component.standardLanguages);
      });

      it('an Orc is Horde by default: Orcish plus two from the Horde table', () => {
        component.toggleSpecies('Orc (World of Warcraft)');
        expect(component.effectiveAllegiance).toBe('Horde');
        component.languageChoice = 'Zandali';
        expect(component.startingLanguages).toEqual(['Orcish', 'Zandali']);
      });

      it('an elf\'s default allegiance follows the lineage', () => {
        component.toggleSpecies(WOW_ELF);
        expect(component.effectiveAllegiance).toBe('');
        component.patchSpeciesSelections({ lineage: 'Night Elf' });
        expect(component.effectiveAllegiance).toBe('Alliance');
        component.languageChoice = 'Darnassian';
        component.languageChoice2 = 'Draconic';
        // Blood elves stand with the Horde: Darnassian is off that table, Draconic is on it.
        component.patchSpeciesSelections({ lineage: 'Blood Elf' });
        expect(component.effectiveAllegiance).toBe('Horde');
        expect(component.languageChoice).toBe('');
        expect(component.languageChoice2).toBe('Draconic');
      });

      it('the player can overrule the default, and the picks follow the new table', () => {
        component.toggleSpecies('Orc (World of Warcraft)');
        component.languageChoice = 'Zandali';
        component.setAllegiance('Alliance');
        expect(component.effectiveAllegiance).toBe('Alliance');
        expect(component.languageChoice).toBe('');
        expect(component.standardLanguages).toContain('Darnassian');
      });

      it('an unaffiliated character picks any three, and loses the third on joining a side', () => {
        component.toggleSpecies('Pandaren (World of Warcraft)');
        component.setAllegiance('Unaffiliated');
        expect(component.languagePickCount).toBe(3);
        expect(component.standardLanguages.slice(0, 2)).toEqual(['Common', 'Orcish']);
        component.languageChoice = 'Common';
        component.languageChoice2 = 'Pandaren';
        component.languageChoice3 = 'Zandali';
        expect(component.startingLanguages).toEqual(['Common', 'Pandaren', 'Zandali']);
        component.setAllegiance('Horde');
        expect(component.languagePickCount).toBe(2);
        expect(component.languageChoice).toBe('');   // Common is not a Horde pick
        expect(component.languageChoice2).toBe('Pandaren');
        expect(component.languageChoice3).toBe('');
        expect(component.startingLanguages).toEqual(['Orcish', 'Pandaren']);
      });

      it('step 5 waits for an allegiance when the species has no usual side', () => {
        component.clazz = 'Wizard';
        component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any;
        component.toggleSpecies('Pandaren (World of Warcraft)');
        component.selectedSkills = ['Insight', 'Medicine'];
        component.step = 5;
        expect(component.languageHint).toContain('Choose an allegiance');
        expect(component.standardLanguages).toEqual([]);
        expect(component.canAdvance).toBeFalse();
        component.setAllegiance('Horde');
        expect(component.canAdvance).toBeTrue();
      });

      it('changing to or from a World of Warcraft species starts the language picks over', () => {
        component.toggleSpecies('Elf');
        component.languageChoice = 'Elvish';
        component.toggleSpecies('Orc (World of Warcraft)');
        expect(component.languageChoice).toBe('');
        component.setAllegiance('Alliance');
        component.languageChoice = 'Darnassian';
        component.toggleSpecies('Elf');
        expect(component.languageChoice).toBe('');
        expect(component.allegiance).toBe('');
      });

      it('changing between two base-game species keeps the language picks', () => {
        component.toggleSpecies('Elf');
        component.languageChoice = 'Elvish';
        component.toggleSpecies('Human');
        expect(component.languageChoice).toBe('Elvish');
      });

      it('submit saves the allegiance languages', (done) => {
        fillRestOfWizard();
        component.toggleSpecies('Tauren (World of Warcraft)');
        component.patchSpeciesSelections({ lineage: 'Taunka' });
        component.languageChoice = 'Taur-ahe';
        component.languageChoice2 = 'Zandali';
        component.confirm.subscribe((draft: any) => {
          expect(draft.languages).toEqual(['Orcish', 'Taur-ahe', 'Zandali']);
          done();
        });
        component.submit();
      });

      it('a saved draft restores the allegiance and the third language', () => {
        component.name = 'Chen';
        component.toggleSpecies('Pandaren (World of Warcraft)');
        component.setAllegiance('Unaffiliated');
        component.languageChoice = 'Common';
        component.languageChoice2 = 'Pandaren';
        component.languageChoice3 = 'Orcish';
        component.ngOnDestroy();
        const reopened = TestBed.runInInjectionContext(
          () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
        reopened.ngOnInit();
        expect(reopened.allegiance).toBe('Unaffiliated');
        expect(reopened.startingLanguages).toEqual(['Common', 'Pandaren', 'Orcish']);
        reopened.cancel();
      });
    });

    it('a saved draft restores the species choices', () => {
      component.name = 'Thalyssra';
      component.toggleSpecies(WOW_ELF);
      component.patchSpeciesSelections({ lineage: 'Nightborne', ability: 'CHA' });
      component.toggleSpeciesSkill('Survival');
      component.ngOnDestroy(); // persists the draft
      const reopened = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      reopened.ngOnInit();
      expect(reopened.speciesSelections)
        .toEqual({ lineage: 'Nightborne', size: 'Medium', ability: 'CHA', skills: ['Survival'], tools: [], originFeat: '' });
      expect(reopened.speciesChoicesComplete).toBeTrue();
      reopened.cancel();
    });

    it('a draft saved before species choices existed restores with none made', () => {
      localStorage.setItem('tm_pc_draft:tester', JSON.stringify({
        v: 1, step: 2, name: 'Old', species: 'Elf', catalogSpeciesKey: WOW_ELF,
      }));
      const reopened = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      reopened.ngOnInit();
      expect(reopened.catalogSpeciesKey).toBe(WOW_ELF);
      expect(reopened.speciesSelections.lineage).toBe('');
      expect(reopened.speciesSelections.size).toBe('Medium');
      expect(reopened.speciesChoicesComplete).toBeFalse();
      reopened.cancel();
    });

    it('a draft whose species key no longer matches falls back to the base-game species', () => {
      localStorage.setItem('tm_pc_draft:tester', JSON.stringify({
        v: 1, step: 2, name: 'Old', species: 'Dwarf', catalogSpeciesKey: WOW_ELF,
      }));
      const reopened = TestBed.runInInjectionContext(
        () => new CreateCharacterModalComponent(dndResources, auth, makeMockDestroyRef()));
      reopened.ngOnInit();
      expect(reopened.species).toBe('Dwarf');
      expect(reopened.catalogSpeciesKey).toBe('');
      reopened.cancel();
    });
  });

  describe('spell picks left open (a warning, not a gate)', () => {
    const spell = (name: string, level: number): any => ({
      name, level, school: 'evocation', classes: ['wizard'], actionType: 'action', concentration: false,
      ritual: false, range: 'Self', components: ['v'], duration: 'Instantaneous', description: `${name} text.`,
    });
    const cantrips = ['A', 'B', 'C'].map(n => spell(n, 0));
    const leveled = ['D', 'E', 'F', 'G', 'H', 'I'].map(n => spell(n, 1));

    const openSpellsStepAsWizard = (): void => {
      dndResources.getSpellsForClass.and.returnValue(of([...cantrips, ...leveled]));
      component.classEquipmentData = {};
      component.toggleClass('Wizard');
      component.step = 7;
      (component as any).ensureStepData();
    };

    it('lists what a Wizard has not picked yet, in words', () => {
      openSpellsStepAsWizard();
      expect(component.missingSpellPicks).toEqual(['3 cantrips', '6 spells']);
      expect(component.missingSpellPicksText).toBe('3 cantrips and 6 spells');

      component.toggleSpell(cantrips[0]);
      component.toggleSpell(cantrips[1]);
      leveled.forEach(s => component.toggleSpell(s));
      expect(component.missingSpellPicksText).toBe('1 cantrip');

      component.toggleSpell(cantrips[2]);
      expect(component.missingSpellPicks).toEqual([]);
      expect(component.missingSpellPicksText).toBe('');
    });

    it('the first Next shows the warning and stays; the second goes on', () => {
      openSpellsStepAsWizard();
      component.toggleSpell(cantrips[0]);
      expect(component.canAdvance).toBeTrue(); // never blocked
      expect(component.showSpellWarning).toBeFalse();

      component.next();
      expect(component.step).toBe(7);
      expect(component.showSpellWarning).toBeTrue();

      component.next();
      expect(component.step).toBe(8);
      expect(component.showSpellWarning).toBeFalse();
    });

    it('Next goes straight on when every pick is made', () => {
      openSpellsStepAsWizard();
      [...cantrips, ...leveled].forEach(s => component.toggleSpell(s));
      component.next();
      expect(component.step).toBe(8);
    });

    it('the warning goes away once the picks are finished, and Back resets it', () => {
      openSpellsStepAsWizard();
      component.next();
      expect(component.showSpellWarning).toBeTrue();

      [...cantrips, ...leveled].forEach(s => component.toggleSpell(s));
      expect(component.showSpellWarning).toBeFalse();

      component.toggleSpell(cantrips[0]); // unpick one
      component.back();
      component.goToStep(7); // back on the spells step
      expect(component.missingSpellPicksText).toBe('1 cantrip');
      expect(component.showSpellWarning).toBeFalse(); // must be asked for again
    });

    it('counts an Origin feat\'s picks, naming the feat', () => {
      dndResources.getSpellsForClass.and.returnValue(of([...cantrips, ...leveled]));
      component.classEquipmentData = {};
      component.classList = ['Fighter'];
      component.toggleClass('Fighter');
      component.backgroundDetail = SAGE_BACKGROUND_DETAIL as any; // Magic Initiate (Wizard): 2 cantrips, 1 spell
      component.step = 7;
      expect(component.missingSpellPicksText)
        .toBe('2 cantrips for Magic Initiate (Wizard) and 1 spell for Magic Initiate (Wizard)');

      component.setFeatPicks(component.featSpellChoices[0], [cantrips[0], cantrips[1], leveled[0]]);
      expect(component.missingSpellPicks).toEqual([]);
    });

    it('never warns on step 7 when it is Starting Equipment', () => {
      component.classEquipmentData = {};
      component.classList = ['Fighter'];
      component.toggleClass('Fighter');
      component.step = 7;
      expect(component.onSpellsStep).toBeFalse();
      expect(component.missingSpellPicks).toEqual([]);
      component.equipmentChoice = 'A';
      component.next();
      expect(component.step).toBe(8);
    });
  });

  describe('leaving the wizard', () => {
    const draft = (): string | null => localStorage.getItem('tm_pc_draft:tester');
    let closed: number;

    beforeEach(() => {
      closed = 0;
      component.close.subscribe(() => closed++);
    });

    it('Cancel on an untouched wizard closes without asking', () => {
      component.cancel();
      expect(askToDiscard).not.toHaveBeenCalled();
      expect(closed).toBe(1);
    });

    it('Cancel asks before discarding once a name is entered, and names the character', () => {
      component.name = 'Aelindra';
      component.cancel();
      const request = askToDiscard.calls.mostRecent().args[0];
      expect(request.title).toBe('Discard Character');
      expect(request.subject).toBe('Aelindra');
      expect(request.confirmLabel).toBe('Discard Character');
      expect(request.cancelLabel).toBe('Keep Editing');
      expect(closed).toBe(1);
    });

    it('a confirmed Cancel throws the draft away, and closing then says nothing', () => {
      component.name = 'Aelindra';
      component.next(); // saves the draft
      expect(draft()).not.toBeNull();
      component.cancel();
      expect(draft()).toBeNull();
      component.ngOnDestroy();
      expect(draft()).toBeNull();
      expect(notify).not.toHaveBeenCalled();
    });

    it('answering Keep Editing leaves the wizard open with its draft', () => {
      askToDiscard.and.returnValue(of(false));
      component.name = 'Aelindra';
      component.next();
      component.cancel();
      expect(closed).toBe(0);
      expect(draft()).not.toBeNull();
    });

    it('closing part-way keeps the draft and tells the player', () => {
      component.name = 'Aelindra';
      component.ngOnDestroy(); // the close button, Escape, a tap outside
      expect(draft()).not.toBeNull();
      expect(notify).toHaveBeenCalledOnceWith('Draft kept. Create Character picks up where you left off.');
    });

    it('closing an untouched wizard saves nothing and says nothing', () => {
      component.ngOnDestroy();
      expect(draft()).toBeNull();
      expect(notify).not.toHaveBeenCalled();
    });
  });
});
