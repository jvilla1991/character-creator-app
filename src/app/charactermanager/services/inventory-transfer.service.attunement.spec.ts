import { TestBed } from '@angular/core/testing';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { InventoryTransferService } from './inventory-transfer.service';
import { PCService } from './pc.service';
import { FollowerService } from './follower.service';
import { PC, PcItem } from '../models/pc';
import { DEMO_MODE_KEY } from 'src/environments/environment';

/**
 * Giving an item away ends its attunement. The server does this for a real
 * transfer; demo mode has no server, so the browser must do the same.
 */
describe('InventoryTransferService: giving an attuned item (demo mode)', () => {
  const ring: PcItem = {
    name: 'Ring of Warding', category: 'gear', qty: 1, rarity: 'RARE', requiresAttunement: true,
    attuned: true, equipped: true,
  };
  const giver = { id: 1, name: 'Vex', campaignId: 3, inventory: [ring] } as PC;
  const receiver = { id: 2, name: 'Thessaly', campaignId: 3, inventory: [] } as unknown as PC;

  let service: InventoryTransferService;
  let pcs: jasmine.SpyObj<PCService>;

  beforeEach(() => {
    localStorage.setItem(DEMO_MODE_KEY, 'true');
    pcs = jasmine.createSpyObj<PCService>('PCService', ['getPCById', 'patchLocalPC', 'getPCs']);
    pcs.getPCById.and.callFake((id: number) => (id === 1 ? giver : id === 2 ? receiver : undefined));
    TestBed.configureTestingModule({
      providers: [
        InventoryTransferService,
        { provide: PCService, useValue: pcs },
        { provide: FollowerService, useValue: jasmine.createSpyObj<FollowerService>('FollowerService', ['list', 'update']) },
        provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(InventoryTransferService);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify(); // demo mode never calls the server
    localStorage.removeItem(DEMO_MODE_KEY);
  });

  it('hands the item over unequipped and attuned to nobody, keeping what it is', async () => {
    await firstValueFrom(service.give(giver, 0, { kind: 'player', id: 2, name: 'Thessaly' }));

    const received = pcs.patchLocalPC.calls.allArgs().find(([id]) => id === 2)![1].inventory!;
    expect(received.length).toBe(1);
    expect('attuned' in received[0]).toBeFalse();
    expect(received[0]).toEqual({
      name: 'Ring of Warding', category: 'gear', qty: 1, rarity: 'RARE', requiresAttunement: true, equipped: false,
    });
    // The giver no longer holds it.
    expect(pcs.patchLocalPC.calls.allArgs().find(([id]) => id === 1)![1].inventory).toEqual([]);
    expect(ring.attuned).toBeTrue(); // the original line object is not changed
  });
});
