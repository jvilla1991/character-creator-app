import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpErrorResponse, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { PCService } from './pc.service';
import { PC, PcItem } from '../models/pc';
import { DEMO_MODE_KEY } from 'src/environments/environment';

const staff: PcItem = {
  name: 'Staff of Skulls (Rare)', category: 'weapon', qty: 1, rarity: 'RARE', requiresAttunement: true,
  attunementNote: 'by a Sorcerer, Warlock, or Wizard',
};
const rope: PcItem = { name: 'Rope', category: 'gear', qty: 1 };
const magic = (name: string, attuned = false): PcItem =>
  ({ name, category: 'gear', qty: 1, rarity: 'UNCOMMON', requiresAttunement: true, ...(attuned ? { attuned: true } : {}) });

function makeWizard(inventory: PcItem[]): PC {
  return { id: 42, name: 'Vex', clazz: 'Wizard', level: 5, playerName: 'Sam', inventory } as PC;
}

/** The character on screen right now (the active PC stream replays its latest value). */
function shownBy(service: PCService): PC {
  const seen: PC[] = [];
  service.getActivePC().subscribe(pc => { if (pc) seen.push(pc); }).unsubscribe();
  return seen[0];
}

describe('PCService attunement', () => {
  let service: PCService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [],
      providers: [PCService, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
    });
    service = TestBed.inject(PCService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('PUTs the new state and the line name to /{id}/inventory/{index}/attunement', (done) => {
    const saved = [rope, { ...staff, attuned: true }];
    service.setAttunement(42, 1, true, 'Staff of Skulls (Rare)').subscribe(inventory => {
      expect(inventory).toEqual(saved);
      done();
    });

    const req = httpMock.expectOne(service.pcUrl + '42/inventory/1/attunement');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ attuned: true, name: 'Staff of Skulls (Rare)' });
    req.flush({ inventory: saved });
  });

  it('sends attuned false to end an attunement', () => {
    service.setAttunement(42, 0, false, 'Ring').subscribe();
    const req = httpMock.expectOne(service.pcUrl + '42/inventory/0/attunement');
    expect(req.request.body).toEqual({ attuned: false, name: 'Ring' });
    req.flush({ inventory: [] });
  });

  it('replaces the inventory of the character on screen with the answer, without a sheet save', () => {
    const wizard = makeWizard([rope, staff]);
    service.setActivePC(wizard); // a member the DM has open: on screen, not in the roster

    service.setAttunement(42, 1, true, staff.name).subscribe();
    const saved = [rope, { ...staff, attuned: true }];
    httpMock.expectOne(service.pcUrl + '42/inventory/1/attunement').flush({ inventory: saved });

    expect(shownBy(service).inventory).toEqual(saved);
    expect(shownBy(service).name).toBe('Vex'); // everything else is as it was
    // httpMock.verify() in afterEach proves there was no PUT of the whole character.
  });

  it('reads an inventory the server sent as JSON text', (done) => {
    service.setAttunement(42, 0, true, staff.name).subscribe(inventory => {
      expect(inventory).toEqual([{ ...staff, attuned: true }]);
      done();
    });
    httpMock.expectOne(service.pcUrl + '42/inventory/0/attunement')
      .flush({ inventory: JSON.stringify([{ ...staff, attuned: true }]) });
  });

  it('passes a refusal through with its message and leaves the sheet as it was', (done) => {
    const wizard = makeWizard([staff]);
    service.setActivePC(wizard);

    service.setAttunement(42, 0, true, staff.name).subscribe({
      next: () => fail('a refusal must not answer'),
      error: (err: HttpErrorResponse) => {
        expect(err.status).toBe(409);
        expect(err.error.message).toBe('Already attuned to 3 items.');
        expect(shownBy(service)).toBe(wizard);
        done();
      },
    });
    httpMock.expectOne(service.pcUrl + '42/inventory/0/attunement')
      .flush({ message: 'Already attuned to 3 items.' }, { status: 409, statusText: 'Conflict' });
  });
});

describe('PCService attunement (demo mode)', () => {
  let service: PCService;

  beforeEach(() => {
    localStorage.setItem(DEMO_MODE_KEY, 'true');
    TestBed.configureTestingModule({
      imports: [],
      providers: [PCService, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
    });
    service = TestBed.inject(PCService);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify(); // demo mode never calls the server
    localStorage.removeItem(DEMO_MODE_KEY);
  });

  const shown = (): PC => shownBy(service);

  it('attunes in the browser with the same result the server gives', async () => {
    service.setActivePC(makeWizard([rope, staff]));
    const inventory = await firstValueFrom(service.setAttunement(42, 1, true, staff.name));
    expect(inventory).toEqual([rope, { ...staff, attuned: true }]);
    expect(shown().inventory).toEqual([rope, { ...staff, attuned: true }]);
  });

  it('ends an attunement', async () => {
    service.setActivePC(makeWizard([{ ...staff, attuned: true }]));
    const inventory = await firstValueFrom(service.setAttunement(42, 0, false, staff.name));
    expect('attuned' in inventory[0]).toBeFalse();
    expect('attuned' in shown().inventory![0]).toBeFalse();
  });

  it('refuses a fourth attunement the way the server does, and changes nothing', async () => {
    const wizard = makeWizard([magic('Ring', true), magic('Cloak', true), magic('Amulet', true), staff]);
    service.setActivePC(wizard);
    const err: HttpErrorResponse = await firstValueFrom(service.setAttunement(42, 3, true, staff.name))
      .then(() => fail('a fourth attunement must be refused'), e => e);
    expect(err.status).toBe(409);
    expect(err.error.message).toBe('Already attuned to 3 items. End an attunement first.');
    expect(shown()).toBe(wizard);
  });

  it('refuses an item that needs no attunement (400) and a line that moved (409)', async () => {
    service.setActivePC(makeWizard([rope, staff]));
    const refusal = (index: number, name: string): Promise<HttpErrorResponse> =>
      firstValueFrom(service.setAttunement(42, index, true, name)).then(() => fail('must be refused'), e => e);

    const notAttunable = await refusal(0, 'Rope');
    expect(notAttunable.status).toBe(400);
    expect(notAttunable.error.message).toBe('This item does not require attunement.');

    const moved = await refusal(0, staff.name);
    expect(moved.status).toBe(409);
    expect(moved.error.message).toBe('Inventory changed. Try again.');
  });

  it('refuses for a character it does not hold', async () => {
    const err: HttpErrorResponse = await firstValueFrom(service.setAttunement(9999, 0, true, 'Ring'))
      .then(() => fail('must be refused'), e => e);
    expect(err.status).toBe(404);
  });
});
