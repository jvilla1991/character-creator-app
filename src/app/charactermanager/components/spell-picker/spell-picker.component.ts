import { ChangeDetectionStrategy, Component, Input, output } from '@angular/core';
import { DndSpell } from '../../models/dnd-api.types';
import { FormsModule } from '@angular/forms';
import { ContentSourceFilterComponent } from '../content-source-filter/content-source-filter.component';
import {
  ContentSource, ContentSourceSelection, allContentSources, anySourceEnabled, isSourceEnabled, spellSource,
} from '../../models/content-source';

/**
 * Reusable spell search-and-select list — extracted from the level-up modal so
 * DM spell grants (spellbook panel) can reuse the exact same filter/limit/toggle
 * behavior instead of re-implementing it. This component is a thin presenter: the
 * caller supplies the already-loaded candidate list and owns the selection state;
 * this component only owns the search box and the limit-enforcing toggle.
 *
 * <p>Limit semantics match the level-up modal's original `filteredSpells` /
 * `toggleSpell`: a limit of `0` hides that kind entirely, `null` means unlimited
 * (never blocks), and any positive number caps how many of that kind may be
 * selected at once.
 *
 * <p>Two opt-in layout switches, both used by the level-up dialog: `flow` lets
 * the list run its full length in the host's own scroll (no second scroll box),
 * and `levelFilter` puts spell-level filters above it so a long list is read one
 * level at a time.
 */

/** A list this short is shown whole; a longer one opens on its highest level. */
const SHORT_LIST = 12;

/** "Cantrips", "1st", "2nd", "3rd", "4th" … for a spell-level filter. */
export function spellLevelLabel(level: number): string {
  if (level === 0) return 'Cantrips';
  const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
  return `${level}${suffix}`;
}
@Component({
    selector: 'app-spell-picker',
    templateUrl: './spell-picker.component.html',
    styleUrls: ['./spell-picker.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, ContentSourceFilterComponent]
})
export class SpellPickerComponent {
  @Input() spells: DndSpell[] = [];
  @Input() selected: DndSpell[] = [];
  @Input() cantripLimit: number | null = null;
  @Input() spellLimit: number | null = null;
  @Input() loading = false;
  /** Show each candidate's one-sentence ELI5 summary under its name. Off by
   *  default; the level-up modal turns it on when the player's ELI5 switch is on. */
  @Input() showEli5 = false;
  /** Let the list run its full length in the host's scroll instead of scrolling
   *  inside its own 220px box. For a host that already scrolls (a dialog). */
  @Input() flow = false;
  /** Offer spell-level filters above the list. They only appear when the list
   *  spans more than one level. */
  @Input() levelFilter = false;
  readonly selectedChange = output<DndSpell[]>();

  readonly levelLabel = spellLevelLabel;

  /** A search looks through every level: typing one lifts the level filter,
   *  and clearing it puts the level back. */
  get search(): string { return this.searchText; }
  set search(value: string) {
    const was = !!this.searchText.trim();
    const is = !!value.trim();
    this.searchText = value;
    if (!this.levelFilter || was === is) return;
    if (is) {
      this.levelBeforeSearch = this.activeLevel;
      this.level = 'all';
    } else if (this.level === 'all' && this.levelBeforeSearch !== null) {
      this.level = this.levelBeforeSearch;
    }
  }
  private searchText = '';
  private levelBeforeSearch: number | 'all' | null = null;

  /** The level the reader picked, or null while the default stands. */
  private level: number | 'all' | null = null;
  /** Base Game / World of Warcraft filter — both on by default. */
  sources: ContentSourceSelection = allContentSources();

  toggleSource(source: ContentSource): void {
    this.sources = { ...this.sources, [source]: !this.sources[source] };
  }

  /** True when every content source is unchecked (the list is empty by choice). */
  get noSourcesEnabled(): boolean {
    return !anySourceEnabled(this.sources);
  }

  /** Candidates by source, limited to the kinds the caller allows: what the
   *  level filters and the search then narrow. */
  private get offered(): DndSpell[] {
    return this.spells.filter(s => {
      if (!isSourceEnabled(this.sources, spellSource(s))) return false;
      if (s.level === 0 && this.cantripLimit === 0) return false;
      if (s.level > 0 && this.spellLimit === 0) return false;
      return true;
    });
  }

  /** The spell levels on offer, lowest first: one filter each. Empty unless the
   *  host asked for filters and there is more than one level to tell apart. */
  get levels(): number[] {
    if (!this.levelFilter) return [];
    const levels = [...new Set(this.offered.map(s => s.level))].sort((a, b) => a - b);
    return levels.length > 1 ? levels : [];
  }

  /**
   * The level being shown. Until the reader picks one, a short list shows
   * every level and a long one opens on its highest level, which is the one a
   * character has usually just gained. A picked level that is no longer on
   * offer (a content source was turned off) falls back the same way.
   */
  get activeLevel(): number | 'all' {
    const levels = this.levels;
    if (!levels.length) return 'all';
    if (this.level === 'all' || (this.level !== null && levels.includes(this.level))) return this.level;
    return this.offered.length <= SHORT_LIST ? 'all' : levels[levels.length - 1];
  }

  setLevel(level: number | 'all'): void {
    this.level = level;
  }

  /** Candidates filtered by source, level and search, limited to the kinds the caller allows. */
  get filteredSpells(): DndSpell[] {
    const q = this.search.trim().toLowerCase();
    const level = this.activeLevel;
    return this.offered.filter(s =>
      (level === 'all' || s.level === level) && (!q || s.name.toLowerCase().includes(q)));
  }

  get selectedCantripCount(): number {
    return this.selected.filter(s => s.level === 0).length;
  }

  get selectedSpellCount(): number {
    return this.selected.filter(s => s.level > 0).length;
  }

  isSelected(spell: DndSpell): boolean {
    return this.selected.some(s => s.name === spell.name);
  }

  /** Toggle selection, enforcing the per-kind limit (null = unlimited, never blocks). */
  toggle(spell: DndSpell): void {
    if (this.isSelected(spell)) {
      this.selectedChange.emit(this.selected.filter(s => s.name !== spell.name));
      return;
    }
    if (spell.level === 0 && this.cantripLimit !== null && this.selectedCantripCount >= this.cantripLimit) return;
    if (spell.level > 0 && this.spellLimit !== null && this.selectedSpellCount >= this.spellLimit) return;
    this.selectedChange.emit([...this.selected, spell]);
  }
}
