import { Component, Input, OnChanges, SimpleChanges, inject, output } from '@angular/core';
import { FollowerCombatant, ParticipantView, SessionStatus } from '../../../models/session';
import { MAX_CUE_BYTES, SessionService, TURN_SOUNDS } from '../../../services/session.service';
import { NotificationService } from '../../../services/notification.service';
import { ConfirmService } from '../../modal/confirm.service';
import { tintFor } from '../../../utils/character-math';
import { SURVIVAL_KEYS, SURVIVAL_LABELS, clampStage } from '../../../utils/survival';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { RewardBarComponent } from '../reward-bar/reward-bar.component';

/**
 * Initiative order — one row per combatant in server-computed turn order, with
 * an Init column, HP bar, AC and conditions. Reuses the Party Vitals Board
 * markup/classes (party-board.component).
 *
 * Turn indication renders the snapshot's per-viewer glow targets verbatim:
 * green on `activeParticipantId`, yellow on `onDeckParticipantId`. Hidden
 * enemies never reach a player's `participants` at all, so no filtering happens
 * here.
 *
 * Initiative entry: the DM edits anyone anytime; a player edits their own row
 * freely in the lobby, and once the encounter is active only while theirs is
 * still unset (late joiner). The DM also gets an encounter bar: add enemy
 * (name + optional AC + optional HP), the enemy-visibility checkbox,
 * the turn-sound picker, and below the board the reward bar (XP or renown to
 * the ticked characters, see RewardBarComponent). Everyone gets their own
 * per-device cue controls: a mute toggle, a volume slider, and an uploaded sound that stands in for the
 * DM's preset on this device only.
 *
 * A PC's followers act on their owner's turn, so they have no place of their
 * own in the order: each sits in a nested row under its owner (folded away by
 * the owner row's toggle) and carries a softer copy of the owner's glow. The
 * DM can damage or heal a follower; nothing else is tracked for them here.
 */
@Component({
    selector: 'app-initiative-panel',
    templateUrl: './initiative-panel.component.html',
    styleUrls: ['./initiative-panel.component.scss'],
    imports: [FormsModule, DecimalPipe, RewardBarComponent]
})
export class InitiativePanelComponent implements OnChanges {
  @Input() participants: ParticipantView[] = [];
  @Input() sessionId!: number | string;
  /** The session's campaign: the DM's reward bar reads its factions. */
  @Input() campaignId!: number | string;
  @Input() dm = false;
  @Input() status: SessionStatus = 'LOBBY';
  @Input() activeParticipantId: number | null = null;
  @Input() onDeckParticipantId: number | null = null;
  @Input() enemiesHidden = true;
  /** Enemies visible but their health withheld (server nulls player-side HP). */
  @Input() enemyHpHidden = false;
  @Input() turnSound: string | null = null;
  /** True when the campaign runs the survival-conditions variant — the DM's
   *  rows then show compact hunger/thirst/fatigue chips so time can be
   *  advanced with the party's state in view. */
  @Input() survivalConditions = false;

  /**
   * A DM clicked a PC row's hero cell to open that character's full sheet.
   * DM-only, PC-only (players' own sheet is already embedded in session mode,
   * and NPCs have no sheet to open). SessionModeComponent owns the actual open.
   */
  readonly openPc = output<ParticipantView>();

  /** Per-row amount typed into the DM's damage/heal box, keyed by participant id. */
  amounts: { [participantId: number]: number | null } = {};

  /** Amount typed into a follower row's damage/heal box, keyed by follower id. */
  followerAmounts: { [followerId: number]: number | null } = {};

  /** Owners (participant ids) whose follower rows this viewer folded away. */
  readonly collapsed = new Set<number>();

  /** Follower ids already seen under each owner, to notice a new arrival. */
  private seenFollowers = new Map<number, Set<number>>();

  /**
   * Follower rows render straight from each snapshot. The one thing kept
   * between snapshots is the fold, so when an owner gains a follower (the DM
   * granted one mid-session) that owner is unfolded: a new follower always
   * arrives in view.
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['participants']) return;
    const seen = new Map<number, Set<number>>();
    for (const p of this.participants) {
      const ids = new Set((p.followers ?? []).map(f => f.followerId));
      const before = this.seenFollowers.get(p.participantId);
      if (before && [...ids].some(id => !before.has(id))) this.collapsed.delete(p.participantId);
      seen.set(p.participantId, ids);
    }
    this.seenFollowers = seen;
  }

  /** Per-row XP amount typed into the DM's award box, keyed by participant id. */
  xpAmounts: { [participantId: number]: number | null } = {};

  // Add-enemy form (DM encounter bar). AC is optional reference info.
  enemyName = '';
  enemyAc: number | null = null;
  enemyHp: number | null = null;
  addingEnemy = false;

  soundOptions = TURN_SOUNDS;

  /** Local (per-device) turn-cue mute — mirrored from localStorage. */
  muted = false;

  /** Local (per-device) cue volume, held as the slider's 0–100 percentage. */
  volume = 100;

  /** True while a per-device uploaded sound is standing in for the DM's preset. */
  customCue = false;

  /** Why the last upload was refused, shown beside the control. */
  cueError: string | null = null;

  private readonly confirmations = inject(ConfirmService);

  constructor(
    private sessionService: SessionService,
    private notifications: NotificationService,
  ) {
    this.muted = this.sessionService.isMuted();
    this.volume = Math.round(this.sessionService.cueVolume() * 100);
    this.customCue = !!this.sessionService.customCue();
  }

  /**
   * Compact survival chips for a PC row (DM view, survival campaigns): "H3"
   * with the stage label in the tooltip; stage 5–6 chips are flagged dire.
   * NPCs render nothing; a never-tracked PC shows the neutral Ok default.
   */
  survivalChips(p: ParticipantView): Array<{ text: string; title: string; dire: boolean }> {
    if (p.npc) return [];
    return SURVIVAL_KEYS.map(key => {
      // Never-tracked PCs sit at the neutral Ok default, same as the panel.
      const stage = clampStage(p.survival?.[key] ?? 2);
      return {
        text: `${key.charAt(0).toUpperCase()}${stage}`,
        title: `${key}: ${SURVIVAL_LABELS[key][stage]} (${stage}/6)`,
        dire: stage >= 5,
      };
    });
  }

  /**
   * Compact spell-slot chips for a caster row (DM glance): "L1 2/4" per level
   * with a remaining slot, dire when fully spent. NPCs and non-casters render
   * nothing. Casting during the session bumps the version, so these stay live.
   */
  slotChips(p: ParticipantView): Array<{ text: string; title: string; dire: boolean }> {
    if (p.npc || !p.spellSlots) return [];
    return Object.keys(p.spellSlots)
      .map(Number)
      .sort((a, b) => a - b)
      .map(lvl => {
        const slot = p.spellSlots![lvl];
        const remaining = slot.max - slot.used;
        return {
          text: `L${lvl} ${remaining}/${slot.max}`,
          title: `Level ${lvl} slots: ${remaining} of ${slot.max} remaining`,
          dire: remaining === 0,
        };
      });
  }

  /**
   * Whether the viewer may type into this row's Init cell. DM: always (until
   * the session ends). Player: own row only — freely in the lobby, and while
   * active only to enter a still-missing value, mirroring the server rule.
   */
  canEditInitiative(p: ParticipantView): boolean {
    if (this.status === 'ENDED') return false;
    if (this.dm) return true;
    if (!p.ownedByMe) return false;
    return this.status === 'LOBBY' || !p.initRolled;
  }

  /** DM-only, PC-only: whether clicking this row's hero cell should open the sheet. */
  canOpenSheet(p: ParticipantView): boolean {
    return this.dm && !p.npc && p.pcId != null;
  }

  onHeroClick(p: ParticipantView): void {
    if (this.canOpenSheet(p)) this.openPc.emit(p);
  }

  /**
   * Whose turn it is, for the hidden status line — the green and gold glows
   * say this to sighted players only. Built from the rows this viewer already
   * sees, so a hidden enemy's turn says nothing rather than naming it. The
   * text changes only when the turn moves, so the 2s poll re-rendering the
   * same string stays silent.
   */
  get turnAnnouncement(): string {
    if (this.status !== 'ACTIVE') return '';
    const byId = (id: number | null) =>
      id == null ? undefined : this.participants.find(p => p.participantId === id);
    const active = byId(this.activeParticipantId);
    if (!active) return '';
    const onDeck = byId(this.onDeckParticipantId);
    return onDeck && onDeck !== active
      ? `${active.name}'s turn. ${onDeck.name} is on deck.`
      : `${active.name}'s turn.`;
  }

  isActive(p: ParticipantView): boolean {
    return p.participantId === this.activeParticipantId;
  }

  isOnDeck(p: ParticipantView): boolean {
    return p.participantId === this.onDeckParticipantId;
  }

  /**
   * The word on a combatant's card for what its frame shows in colour: "Up"
   * for the green frame, "Next" for the gold one. One combatant alone is both
   * active and on deck, and reads "Up".
   */
  turnTag(p: ParticipantView): 'Up' | 'Next' | null {
    if (this.isActive(p)) return 'Up';
    return this.isOnDeck(p) ? 'Next' : null;
  }

  /** DM adds an enemy; it parks at the bottom until it gets an initiative. */
  addEnemy(): void {
    const name = this.enemyName.trim();
    if (!name || this.addingEnemy) return;
    this.addingEnemy = true;
    this.sessionService.addEnemy(this.sessionId, name, this.enemyAc, this.enemyHp).subscribe({
      next: () => {
        this.enemyName = '';
        this.enemyAc = null;
        this.enemyHp = null;
        this.addingEnemy = false;
      },
      error: err => {
        this.notifications.error('Could not add the enemy. Try again.', err);
        this.addingEnemy = false;
      },
    });
  }

  /** The DM's three-way enemy visibility, derived from the two session flags. */
  get visibilityMode(): 'hidden' | 'no-hp' | 'full' {
    if (this.enemiesHidden) return 'hidden';
    return this.enemyHpHidden ? 'no-hp' : 'full';
  }

  /**
   * DM picked a visibility mode — mapped back onto the two session flags.
   * `field` is the select it came from: on failure it goes back to the mode
   * the players actually have, not the one the DM picked.
   */
  onVisibilityChange(mode: string, field?: HTMLSelectElement): void {
    const enemiesHidden = mode === 'hidden';
    const enemyHpHidden = mode === 'no-hp';
    this.sessionService.setVisibility(this.sessionId, enemiesHidden, enemyHpHidden).subscribe({
      error: err => {
        if (field) field.value = this.visibilityMode;
        this.notifications.error('Could not change what players see. Try again.', err);
      },
    });
  }

  /** True when this row's health should render as withheld (an enemy row whose
   *  HP the server nulled — the "see enemies, hide health" state — or an enemy
   *  the DM never gave HP). PCs always show their bar. */
  hpWithheld(p: ParticipantView): boolean {
    return p.npc && p.hpMax == null;
  }

  /** DM picks the encounter cue; preview it immediately so they hear the choice. */
  onSoundChange(key: string, field?: HTMLSelectElement): void {
    const sound = key || null;
    this.sessionService.setSound(this.sessionId, sound).subscribe({
      error: err => {
        if (field) field.value = this.turnSound || '';
        this.notifications.error('Could not change the turn sound. Try again.', err);
      },
    });
    if (sound) this.sessionService.playCue(sound);
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.sessionService.setMuted(this.muted);
  }

  /** Slider moved. Stored per device, like the mute — nothing syncs. */
  onVolumeChange(raw: string | number): void {
    const pct = Number(raw);
    this.volume = Math.min(100, Math.max(0, isFinite(pct) ? Math.round(pct) : 100));
    this.sessionService.setCueVolume(this.volume / 100);
  }

  /**
   * Play the cue as it stands, so a volume change or a fresh upload can be
   * heard without waiting for a turn to pass. Falls back to the chime preset
   * when the DM has the cue switched off, since the preview is about this
   * device's sound, not the session's setting.
   */
  previewCue(): void {
    this.sessionService.playCue(this.turnSound || 'chime');
  }

  /**
   * Take an uploaded sound as this device's cue, replacing whichever preset the
   * DM picked. It is read into a data URL and kept in localStorage next to the
   * mute — there is no upload endpoint and no sharing: each person brings their
   * own sound. Oversized or non-audio files are refused here, before the read.
   */
  onCueFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';            // so re-picking the same file fires change again
    if (!file) return;
    this.cueError = null;
    if (file.type && !file.type.startsWith('audio/')) {
      this.cueError = 'That file is not audio.';
      return;
    }
    if (file.size > MAX_CUE_BYTES) {
      this.cueError = 'Too big — keep the sound under 1 MB.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (this.sessionService.setCustomCue(String(reader.result))) {
        this.customCue = true;
        this.previewCue();
      } else {
        this.cueError = 'Could not save the sound on this device — try a smaller file.';
      }
    };
    reader.onerror = () => { this.cueError = 'Could not read that file.'; };
    reader.readAsDataURL(file);
  }

  /** Drop the uploaded sound and go back to the DM's chosen preset. */
  clearCueFile(): void {
    this.sessionService.setCustomCue(null);
    this.customCue = false;
    this.cueError = null;
  }

  /** `field` is the input it was typed into; a failed save puts it back. */
  onInitiative(p: ParticipantView, raw: string, field?: HTMLInputElement): void {
    const value = parseInt(raw, 10);
    if (isNaN(value)) return;
    this.sessionService.setInitiative(this.sessionId, p.participantId, value).subscribe({
      error: err => {
        if (field) field.value = p.initRolled && p.initiative != null ? String(p.initiative) : '';
        this.notifications.error(`Could not set ${p.name}'s initiative. Try again.`, err);
      },
    });
  }

  /** Apply the row's typed amount as damage (sign +1) or healing (sign -1). */
  adjustHp(p: ParticipantView, sign: 1 | -1): void {
    const amt = this.amounts[p.participantId];
    if (amt == null || amt <= 0) return;
    this.sessionService.applyDamage(this.sessionId, p.participantId, sign * amt).subscribe({
      next: () => (this.amounts[p.participantId] = null),
      // The typed amount stays in the box, ready to resend.
      error: err => this.notifications.error(sign > 0
        ? `Could not damage ${p.name}. Try again.`
        : `Could not heal ${p.name}. Try again.`, err),
    });
  }

  /** True when any combatant has followers: every row then keeps the toggle's
   *  slot, so the portraits stay in one column. */
  get anyFollowers(): boolean {
    return this.participants.some(p => p.followers?.length);
  }

  toggleFollowers(p: ParticipantView): void {
    if (!this.collapsed.delete(p.participantId)) this.collapsed.add(p.participantId);
  }

  /** DM: apply the follower row's typed amount as damage (+1) or healing (-1). */
  adjustFollowerHp(f: FollowerCombatant, sign: 1 | -1): void {
    const amt = this.followerAmounts[f.followerId];
    if (amt == null || amt <= 0) return;
    this.sessionService.damageFollower(this.sessionId, f.followerId, sign * amt).subscribe({
      next: () => (this.followerAmounts[f.followerId] = null),
      // The typed amount stays in the box, ready to resend.
      error: err => this.notifications.error(sign > 0
        ? `Could not damage ${f.name}. Try again.`
        : `Could not heal ${f.name}. Try again.`, err),
    });
  }

  /** Award the row's typed XP to that PC, then toast the new total. */
  giveXp(p: ParticipantView): void {
    const amt = this.xpAmounts[p.participantId];
    if (amt == null || amt === 0) return;
    this.sessionService.awardXp(this.sessionId, p.participantId, amt).subscribe({
      next: result => {
        this.xpAmounts[p.participantId] = null;
        const e = result.awarded[0];
        if (e) this.notifications.notify(`${e.name}: ${e.xp} XP (${this.signed(e.delta)})`);
      },
      error: err => this.notifications.error(`Could not award XP to ${p.name}. Try again.`, err),
    });
  }

  /** Format a delta with an explicit sign for the toast (e.g. +500, -100). */
  private signed(n: number): string {
    return n >= 0 ? `+${n}` : `${n}`;
  }

  /** The five meter positions, so the tracker can render clickable pips. */
  readonly inspirationSlots = [0, 1, 2, 3, 4];

  /**
   * DM clicks pip `index` on a combatant's meter: set it to `index + 1`, or
   * drop to `index` when that pip is already the last filled one — so one
   * control both grants and takes away. Filling the meter grants Heroic
   * Inspiration.
   */
  setInspiration(p: ParticipantView, index: number): void {
    const current = p.inspirationPips ?? 0;
    const target = current === index + 1 ? index : index + 1;
    this.sessionService.setInspiration(this.sessionId, p.participantId, target).subscribe({
      next: state => {
        const row = state.participants.find(x => x.participantId === p.participantId);
        const heroicNow = !!row?.heroicInspiration && !p.heroicInspiration;
        this.notifications.notify(heroicNow
          ? `${p.name} gains Heroic Inspiration!`
          : `${p.name}: inspiration ${row?.inspirationPips ?? 0}/5`);
      },
      error: err => this.notifications.error(`Could not change ${p.name}'s inspiration. Try again.`, err),
    });
  }

  /**
   * DM disconnects a combatant from the session — same endpoint a player's own
   * Leave uses (the server authorizes the DM to remove anyone). PC rows get a
   * confirm (kicking a player is disruptive); enemy rows remove immediately.
   */
  removeParticipant(p: ParticipantView): void {
    if (p.npc) { this.reallyRemove(p); return; }
    this.confirmations.confirm({
      title: 'Remove from Session',
      subject: p.name,
      message: 'leaves the session. They can join again while it is live.',
      confirmLabel: 'Remove',
    }).subscribe(() => this.reallyRemove(p));
  }

  private reallyRemove(p: ParticipantView): void {
    this.sessionService.leave(this.sessionId, p.participantId).subscribe({
      error: err => this.notifications.error(`Could not remove ${p.name} from the session. Try again.`, err),
    });
  }

  tintFor(p: ParticipantView): string {
    return tintFor({ portraitTint: p.portraitTint });
  }

  initialsFor(p: ParticipantView): string {
    return (p.portraitInitials || p.name.slice(0, 2)).toUpperCase();
  }

  hpPct(p: Pick<ParticipantView, 'hpMax' | 'hpCurrent'>): number {
    const max = p.hpMax ?? 0;
    const cur = p.hpCurrent ?? 0;
    return max <= 0 ? 0 : Math.max(0, Math.min(100, (cur / max) * 100));
  }

  bloodied(p: Pick<ParticipantView, 'hpMax' | 'hpCurrent'>): boolean {
    const max = p.hpMax ?? 0;
    const cur = p.hpCurrent ?? 0;
    return max > 0 && cur <= max / 2;
  }

  trackByParticipant(_: number, p: ParticipantView): number {
    return p.participantId;
  }
}
