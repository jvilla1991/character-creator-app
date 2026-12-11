import { ChangeDetectorRef, Component, DestroyRef, ElementRef, OnInit, computed, inject, input, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { CampaignService } from '../../services/campaign.service';
import { PC } from '../../models/pc';
import { PCService } from '../../services/pc.service';
import { CharacterModalService } from '../../services/character-modal.service';
import { CampaignModalService } from '../../services/campaign-modal.service';
import { JoinModalService } from '../../services/join-modal.service';
import { UiStateService } from '../../services/ui-state.service';
import { CurrentUserService } from '../../services/current-user.service';
import { tintFor } from '../../utils/character-math';
import { PcPortraitComponent } from '../pc-portrait/pc-portrait.component';
import { ScrollFadeDirective } from '../scroll-fade/scroll-fade.directive';
import { FormsModule } from '@angular/forms';
import { CampaignSidebarComponent } from '../campaign-sidebar/campaign-sidebar.component';
import { SessionModeComponent } from '../session-mode/session-mode.component';
import { SessionLiveBannerComponent } from '../session-live-banner/session-live-banner.component';
import { RouterOutlet } from '@angular/router';
import { CampaignDashboardComponent } from '../campaign-dashboard/campaign-dashboard.component';
import { AsyncPipe, DOCUMENT } from '@angular/common';
import { DialogDirective } from '../modal/dialog.directive';
import { ClassDisplayPipe } from '../../pipes/class-display.pipe';
import { classDisplayName } from '../../utils/class-display';

@Component({
    selector: 'app-sidenav',
    templateUrl: './sidenav.component.html',
    styleUrls: ['./sidenav.component.scss'],
    imports: [FormsModule, CampaignSidebarComponent, SessionModeComponent, SessionLiveBannerComponent, RouterOutlet, CampaignDashboardComponent, AsyncPipe, DialogDirective, ClassDisplayPipe, PcPortraitComponent, ScrollFadeDirective]
})
export class SidenavComponent implements OnInit {
  // Still declared so the parent template's [pcs]="pcs" binding compiles cleanly.
  // Internal data comes directly from pcsByParty$ below.
  readonly pcs = input.required<PC[]>();

  query = '';
  /** Mobile only: whether the party pane is slid in over the sheet. Ignored at desktop widths. */
  drawerOpen = false;
  private readonly mobileMenuButton = viewChild<ElementRef<HTMLButtonElement>>('mobileMenuButton');
  activePC$ = this.pcService.activePC$;
  readonly isPlayer = this.uiState.isPlayer;
  readonly isDm = this.uiState.isDm;
  // When set, Session Mode takes over the main content area for everyone…
  readonly activeSessionId = this.uiState.activeSessionId;
  // …unless a DM cross-linked into a member's sheet (dmReturn shows the back bar).
  readonly dmReturn = this.uiState.dmReturn;
  readonly sessionOverlayVisible = this.uiState.sessionOverlayVisible;
  user = this.currentUser.getUser();

  private readonly campaigns = toSignal(inject(CampaignService).campaigns$, { initialValue: [] });
  /**
   * The phone top bar's title in DM view: the campaign on screen. It used to
   * show the last hero opened in player view, which the DM was not looking at.
   */
  readonly dmTitle = computed(() => {
    const id = this.uiState.activeCampaignId();
    return this.campaigns().find(c => c.id === id)?.name ?? null;
  });

  private allPcs: PC[] = [];
  /** The roster fetch failed: say so, with a retry, instead of "no characters". */
  readonly pcsLoadFailed = this.pcService.loadFailed;
  private readonly doc = inject(DOCUMENT);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(
    private pcService: PCService,
    private characterModal: CharacterModalService,
    private campaignModal: CampaignModalService,
    private joinModal: JoinModalService,
    private uiState: UiStateService,
    private currentUser: CurrentUserService,
    private destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    // The drawer only exists below 820px. If the window grows past that with
    // the drawer open, drop it, or <main> would stay inert on a desktop layout.
    const desktop = this.doc.defaultView?.matchMedia?.('(min-width: 821px)');
    if (desktop) {
      const onChange = (e: MediaQueryListEvent) => { if (e.matches) this.closeDrawer(); };
      desktop.addEventListener('change', onChange);
      this.destroyRef.onDestroy(() => desktop.removeEventListener('change', onChange));
    }

    this.pcService.pcs$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(pcs => {
        this.allPcs = pcs;
      });
  }

  retryPcs(): void {
    this.pcService.refreshPCs();
  }

  /** The full roster, filtered by the current search query. */
  get filteredPcs(): PC[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.allPcs;

    return this.allPcs.filter(pc =>
      pc.name.toLowerCase().includes(q) ||
      (pc.player ?? pc.playerName ?? '').toLowerCase().includes(q) ||
      classDisplayName(pc.clazz, pc.subclass, pc.specialization).toLowerCase().includes(q)
    );
  }

  /** Mobile drawer controls — no-ops visually at desktop widths (drawer CSS only applies <=820px). */
  toggleDrawer(): void { this.drawerOpen = !this.drawerOpen; }
  /** Opened from the page itself (the DM's empty state). Only where the party
   *  pane is a drawer: at desktop widths an open drawer would leave <main> inert. */
  openDrawer(): void {
    const view = this.doc.defaultView;
    if (view?.matchMedia && !view.matchMedia('(max-width: 820px)').matches) return;
    this.drawerOpen = true;
  }
  closeDrawer(): void {
    if (!this.drawerOpen) return;
    this.drawerOpen = false;
    // Render now, so <main> drops `inert` before focus moves into it. While the
    // drawer is open the page behind it is inert, and an inert element cannot
    // take focus: without this the focus() below silently fails, and a wizard
    // opened from the drawer records the hidden drawer button as its opener.
    this.cdr.detectChanges();
    // The wizard captures its opener and restores focus when it closes.
    // Give it a visible return target before opening it, rather than leaving
    // focus on a button in the off-screen drawer that can scroll the page.
    this.mobileMenuButton()?.nativeElement.focus({ preventScroll: true });
  }

  setActivePC(pc: PC): void {
    this.pcService.setActivePC(pc);
    // On mobile, picking a hero should reveal their sheet, so dismiss the drawer.
    this.closeDrawer();
  }

  /** Maps portraitTint to a CSS background value. Delegates to shared utility. */
  tintFor(pc: PC): string { return tintFor(pc); }

  /** Initials for the portrait circle — uses portraitInitials if set, else first two letters of name. */
  initialsFor(pc: PC): string {
    return (pc.portraitInitials || pc.name.slice(0, 2)).toUpperCase();
  }

  forgeHero(): void { this.closeDrawer(); this.characterModal.openCreateModal(); }

  newCampaign(): void { this.closeDrawer(); this.campaignModal.openCreateModal(); }

  joinCampaign(): void { this.closeDrawer(); this.joinModal.open(); }

  /** Account-row tint, reusing the shared portrait util. */
  get userTint(): string { return tintFor({ portraitTint: this.user.tint }); }

  openSettings(): void { this.closeDrawer(); this.uiState.openSettings(); }

  /** Return a cross-linked DM from a member's sheet to the campaign dashboard. */
  backToCampaign(): void { this.closeDrawer(); this.uiState.returnToCampaign(); }
}
