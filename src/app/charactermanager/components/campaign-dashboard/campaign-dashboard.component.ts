import { Component, OnDestroy, OnInit, inject, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, combineLatest, Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { Campaign } from '../../models/campaign';
import { PC } from '../../models/pc';
import { CampaignService } from '../../services/campaign.service';
import { CampaignModalService } from '../../services/campaign-modal.service';
import { PCService } from '../../services/pc.service';
import { SessionService } from '../../services/session.service';
import { UiStateService } from '../../services/ui-state.service';
import { NotificationService } from '../../services/notification.service';
import { SessionState } from '../../models/session';
import { passiveScore, tintFor } from '../../utils/character-math';
import { describeGameTime } from '../../utils/survival';
import { BoardFollowerRef, PartyBoardComponent } from './party-board/party-board.component';
import { PartyTreasuryComponent } from './party-treasury/party-treasury.component';
import { CuratedShopsComponent } from './curated-shops/curated-shops.component';
import { CuratedEncountersComponent } from './curated-encounters/curated-encounters.component';
import { CuratedLootComponent } from './curated-loot/curated-loot.component';
import { CampaignNotesComponent } from './campaign-notes/campaign-notes.component';
import { CampaignWeekComponent } from './campaign-week/campaign-week.component';
import { ModalComponent } from '../modal/modal.component';
import { AsyncPipe } from '@angular/common';
import { ContextHelpComponent } from '../context-help/context-help.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ClassDisplayPipe } from '../../pipes/class-display.pipe';

interface DashboardVm {
  campaign: Campaign;
  members: PC[];
  avgLevel: string;
  topPassivePerception: number | string;
  activeConditions: number;
  liveSession: SessionState | null;
}

/**
 * DM dashboard shell: header + aggregate vitals strip + party board + party
 * treasury. Shows an empty state until a campaign is selected in the campaign
 * sidebar.
 *
 * Members come from CampaignService.getMembers — in real mode this is the
 * DM-scoped projection, so the board includes other players' bound characters.
 */
@Component({
    selector: 'app-campaign-dashboard',
    templateUrl: './campaign-dashboard.component.html',
    styleUrls: ['./campaign-dashboard.component.scss'],
    imports: [PartyBoardComponent, PartyTreasuryComponent, CuratedShopsComponent, CuratedEncountersComponent, CuratedLootComponent, CampaignNotesComponent, CampaignWeekComponent, ModalComponent, AsyncPipe, ClassDisplayPipe, ContextHelpComponent, EmptyStateComponent]
})
export class CampaignDashboardComponent implements OnInit, OnDestroy {
  /** In-world clock label for the header chip (campaigns$ keeps it fresh). */
  readonly describeGameTime = describeGameTime;

  // Bump to re-pull the member projection (after a bind/unbind).
  private membersRefresh$ = new BehaviorSubject<void>(undefined);

  // The rest of this chain is genuinely reactive RxJS (switchMap over HTTP),
  // so the campaign-id signal is bridged in with toObservable.
  vm$: Observable<DashboardVm | null> = combineLatest([
    toObservable(this.uiState.activeCampaignId),
    this.campaignService.campaigns$,
    this.membersRefresh$,
  ]).pipe(
    switchMap(([activeId, campaigns]) => {
      const campaign = campaigns.find(c => c.id === activeId) ?? null;
      if (!campaign) return of(null);
      return combineLatest([
        this.campaignService.getMembers(campaign.id),
        this.sessionService.getActiveForCampaign(campaign.id),
      ]).pipe(
        map(([members, liveSession]) => this.buildVm(campaign, members, liveSession)),
      );
    })
  );

  /** All of the current user's characters — the bind pool for Manage Party. */
  allPcs$ = this.pcService.pcs$;
  managePartyOpen = false;

  // A player joining from their own device doesn't touch this client — refetch
  // members when the DM's tab regains focus (and via the manual ↻ button). No
  // background polling: zero idle requests to App Runner.
  private readonly onVisible = () => {
    if (document.visibilityState === 'visible') this.membersRefresh$.next();
  };

  private readonly notifications = inject(NotificationService);
  private readonly campaignModal = inject(CampaignModalService);

  // ── The empty state ("No Campaign Chosen") ─────────────────────────────────
  /** Whether there is a campaign to choose: decides between "choose one" and
   *  "you have none yet", and whether a phone gets the Open Campaigns button. */
  readonly hasCampaigns = toSignal(
    this.campaignService.campaigns$.pipe(map(campaigns => campaigns.length > 0)),
    { initialValue: false },
  );
  /** The campaign list did not load: say so, with a retry, instead of "none yet". */
  readonly loadFailed = this.campaignService.loadFailed;
  /** Asks the shell for the campaign list, which is a drawer on a phone. */
  readonly openCampaigns = output<void>();

  newCampaign(): void {
    this.campaignModal.openCreateModal();
  }

  retryCampaigns(): void {
    this.campaignService.refreshCampaigns();
  }

  constructor(
    private campaignService: CampaignService,
    private pcService: PCService,
    private sessionService: SessionService,
    private uiState: UiStateService,
  ) {}

  ngOnInit(): void {
    document.addEventListener('visibilitychange', this.onVisible);
  }

  ngOnDestroy(): void {
    document.removeEventListener('visibilitychange', this.onVisible);
  }

  /** Manual member refetch (the ↻ button on the party board). */
  refreshMembers(): void {
    this.membersRefresh$.next();
  }

  /**
   * Open a live Session Mode lobby for this campaign and switch the main view to
   * the initiative tracker. The session is server-authoritative; we just store
   * its id so the sidenav overlay takes over. (Initiative is then entered inside
   * the session via the DM controls.)
   */
  startSession(campaign: Campaign): void {
    this.sessionService.createSession(campaign.id).subscribe({
      next: state => this.uiState.openSession(String(state.sessionId)),
      error: err => {
        // Lost a race with an existing live session — just resume it.
        if (err?.status === 409) { this.resumeSession(campaign); return; }
        this.notifications.error('Could not start the session. Try again.', err);
      },
    });
  }

  /** Re-enter the campaign's existing live session. */
  resumeSession(campaign: Campaign): void {
    this.sessionService.getActiveForCampaign(campaign.id).subscribe(session => {
      if (session) this.uiState.openSession(String(session.sessionId));
    });
  }

  private buildVm(campaign: Campaign, members: PC[], liveSession: SessionState | null): DashboardVm {
    const avgLevel = members.length
      ? (members.reduce((s, m) => s + m.level, 0) / members.length).toFixed(1)
      : '—';
    const topPassivePerception = members.length
      ? Math.max(...members.map(m => passiveScore(m, 'Perception', 'WIS')))
      : '—';
    const activeConditions = members.reduce((s, m) => s + (m.conditions?.length ?? 0), 0);
    return { campaign, members, avgLevel, topPassivePerception, activeConditions, liveSession };
  }

  /**
   * Cross-link: open the clicked hero's full sheet in Player mode, where the DM
   * can edit it inline. For the DM's own characters the full PC is already in the
   * local store. For other players' members we only hold the privacy-limited
   * projection, so we fetch the complete sheet via the DM-authorized path before
   * opening (the dashboard only ever lists members the DM is allowed to edit).
   */
  openHero(pc: PC): void {
    const show = (sheet: PC): void => {
      this.pcService.setActivePC(sheet);
      this.uiState.viewHeroAsDm();
    };
    const owned = this.pcService.getPCById(pc.id);
    if (owned) {
      show(owned);
      return;
    }
    this.pcService.getPCByIdAsDm(pc.id).subscribe({
      next: full => show(full?.id ? full : pc),
      error: err => {
        // Fall back to the projection so the sheet still opens — but say so,
        // since edits made on it will be refused.
        this.notifications.error(`Could not load all of ${pc.name}'s sheet. Edits may not save — reopen it to retry.`, err);
        show(pc);
      },
    });
  }

  /**
   * Cross-link to a follower: open its owner's sheet exactly as openHero does,
   * with a request left in UiState for the follower on top of it. The sheet
   * picks the request up and opens that follower itself, so Back steps
   * follower → member sheet → campaign, the same as from the Followers tab.
   */
  openFollower(ref: BoardFollowerRef): void {
    this.uiState.requestFollower(ref.owner.id, ref.follower.id);
    this.openHero(ref.owner);
  }

  // --- Delete campaign ------------------------------------------------------
  // Confirmation modal; the delete erases sessions/encounters/shops/notes and
  // RELEASES member characters (backend SET NULL — they are never deleted).

  deleteCampaignOpen = false;
  deletingCampaign = false;

  openDeleteCampaign(): void { this.deleteCampaignOpen = true; }
  closeDeleteCampaign(): void { this.deleteCampaignOpen = false; }

  confirmDeleteCampaign(campaign: Campaign): void {
    this.deletingCampaign = true;
    this.campaignService.deleteCampaign(campaign.id).subscribe({
      next: () => {
        this.deletingCampaign = false;
        this.closeDeleteCampaign();
        // Back to the "No Campaign Chosen" empty state; the sidebar row
        // disappears reactively via campaigns$.
        this.uiState.setActiveCampaign(null);
      },
      error: err => {
        this.deletingCampaign = false;
        this.notifications.error('Could not delete the campaign. Try again.', err);
      },
    });
  }

  // --- Manage Party (bind/unbind characters) -------------------------------

  openManageParty(): void { this.managePartyOpen = true; }
  closeManageParty(): void { this.managePartyOpen = false; this.membersRefresh$.next(); }

  boundTint(pc: PC): string { return tintFor(pc); }

  initialsFor(pc: PC): string {
    return (pc.portraitInitials || pc.name.slice(0, 2)).toUpperCase();
  }

  /** True if the PC is explicitly bound to this campaign. */
  isBound(pc: PC, campaign: Campaign): boolean {
    return pc.campaignId != null && String(pc.campaignId) === campaign.id;
  }

  /** Bind (or unbind) a character to the campaign and persist via PCService. */
  toggleMembership(pc: PC, campaign: Campaign): void {
    const campaignId = this.isBound(pc, campaign) ? null : campaign.id;
    this.pcService.updatePC({ ...pc, campaignId }).subscribe({
      next: () => this.membersRefresh$.next(),
      error: err => this.notifications.error(
        campaignId ? `Could not add ${pc.name} to the party. Try again.` : `Could not remove ${pc.name} from the party. Try again.`, err),
    });
  }
}
