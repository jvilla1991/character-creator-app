import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { CampaignDashboardComponent } from './campaign-dashboard.component';
import { CampaignService } from '../../services/campaign.service';
import { CampaignModalService } from '../../services/campaign-modal.service';
import { PCService } from '../../services/pc.service';
import { SessionService } from '../../services/session.service';
import { UiStateService } from '../../services/ui-state.service';
import { NotificationService } from '../../services/notification.service';
import { Campaign } from '../../models/campaign';
import { PC } from '../../models/pc';

// The empty state only ("No Campaign Chosen"): no campaign is active, so none
// of the dashboard's panels are created.
describe('CampaignDashboardComponent empty state', () => {
  let fixture: ComponentFixture<CampaignDashboardComponent>;
  let campaigns$: BehaviorSubject<Campaign[]>;
  let loadFailed: ReturnType<typeof signal<boolean>>;
  let campaignService: jasmine.SpyObj<CampaignService>;
  let campaignModal: jasmine.SpyObj<CampaignModalService>;

  const campaign = (id: string): Campaign =>
    ({ id, name: 'The Veiled Compass', party: '', setting: '', session: 1, next: '', arc: '',
       tint: 'celestial', chronicle: '', secrets: '', threads: [] } as Campaign);

  const el = (): HTMLElement => fixture.nativeElement;
  const copy = (): string => el().querySelector('.empty-sub')!.textContent!.replace(/\s+/g, ' ').trim();
  const buttons = (): HTMLButtonElement[] => Array.from(el().querySelectorAll('.empty-actions button'));
  const labels = (): string[] => buttons().map(b => b.textContent!.trim());
  const button = (label: string): HTMLButtonElement => buttons().find(b => b.textContent!.trim() === label)!;

  beforeEach(async () => {
    campaigns$ = new BehaviorSubject<Campaign[]>([]);
    loadFailed = signal(false);
    campaignService = jasmine.createSpyObj<CampaignService>('CampaignService',
      ['getMembers', 'refreshCampaigns'],
      { campaigns$: campaigns$.asObservable(), loadFailed });
    campaignModal = jasmine.createSpyObj<CampaignModalService>('CampaignModalService', ['openCreateModal']);

    await TestBed.configureTestingModule({
      imports: [CampaignDashboardComponent],
      providers: [
        { provide: CampaignService, useValue: campaignService },
        { provide: CampaignModalService, useValue: campaignModal },
        { provide: PCService, useValue: { pcs$: new BehaviorSubject<PC[]>([]).asObservable() } },
        { provide: SessionService, useValue: jasmine.createSpyObj<SessionService>('SessionService', ['getActiveForCampaign']) },
        { provide: UiStateService, useValue: { activeCampaignId: signal<string | null>(null).asReadonly() } },
        { provide: NotificationService, useValue: jasmine.createSpyObj<NotificationService>('NotificationService', ['error']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CampaignDashboardComponent);
    fixture.detectChanges();
  });

  it('with no campaigns: says so and offers New Campaign as the one main button', () => {
    expect(copy()).toBe('You have no campaigns yet. Start your first one.');
    expect(labels()).toEqual(['New Campaign']);
    expect(button('New Campaign').classList).toContain('primary');
  });

  it('with campaigns: offers the list first, New Campaign second', () => {
    campaigns$.next([campaign('c1')]);
    fixture.detectChanges();

    expect(copy()).toContain('Open your campaigns to choose one, or start a new one.');
    expect(labels()).toEqual(['Open Campaigns', 'New Campaign']);
    expect(button('Open Campaigns').classList).toContain('primary');
    expect(button('New Campaign').classList).not.toContain('primary');
  });

  it('New Campaign opens the create-campaign dialog', () => {
    button('New Campaign').click();
    expect(campaignModal.openCreateModal).toHaveBeenCalledTimes(1);
  });

  it('Open Campaigns asks the shell for the campaign list', () => {
    campaigns$.next([campaign('c1')]);
    fixture.detectChanges();
    let asked = 0;
    fixture.componentInstance.openCampaigns.subscribe(() => asked++);

    button('Open Campaigns').click();

    expect(asked).toBe(1);
  });

  it('when the list failed to load: says so and retries, instead of "none yet"', () => {
    loadFailed.set(true);
    fixture.detectChanges();

    expect(copy()).toBe('Could not load your campaigns.');
    expect(labels()).toEqual(['Try again', 'New Campaign']);
    expect(button('Try again').classList).toContain('primary');
    expect(button('New Campaign').classList).not.toContain('primary');

    button('Try again').click();
    expect(campaignService.refreshCampaigns).toHaveBeenCalledTimes(1);
  });
});
