import { ChangeDetectionStrategy, Component, computed, inject, signal, Signal } from '@angular/core';
import { GamesService } from '../../services/games.service';
import { CLUB_CONFIG } from '../../models/club-config';
import { StoryPreviewComponent, StoryDayGroup } from '../story-preview/story-preview.component';
import { CalFiltersComponent } from '../cal-filters/cal-filters.component';
import { CalTableComponent } from '../cal-table/cal-table.component';
import { StoryControlsComponent } from '../story-controls/story-controls.component';
import { StoryExportButtonComponent } from '../story-export-button/story-export-button.component';
import { CalFilters } from '../../models/cal-filters.model';
import { Game } from '../../models/game.model';
import { BackgroundSettings, StorySettings } from '../../models/story-settings.model';

@Component({
  selector: 'app-cal',
  standalone: true,
  imports: [
    CalFiltersComponent,
    CalTableComponent,
    StoryPreviewComponent,
    StoryControlsComponent,
    StoryExportButtonComponent
  ],
  templateUrl: './cal.component.html',
  styleUrl: './cal.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalComponent {
  private readonly gamesService = inject(GamesService);
  private readonly club = inject(CLUB_CONFIG);

  readonly currentStep = signal(1);
  readonly steps = [
    { id: 1, label: 'Wedstrijden kiezen' },
    { id: 2, label: 'Achtergrond' },
    { id: 3, label: 'Downloaden' }
  ] as const;
  readonly displayedColumns = ['selected', 'title', 'team', 'isHomeGame', 'date', 'time'];

  /**
   * Bron-state. Alles hieronder is afgeleid met `computed`, dus er is niets meer
   * dat handmatig bijgewerkt of opnieuw toegekend moet worden.
   */
  readonly filters = signal<CalFilters>({
    deselectedTeams: [],
    onlyHomeGames: false,
    startDate: this.gamesService.defaultStartDate,
    endDate: this.gamesService.defaultEndDate
  });
  readonly deselectedGameIds = signal<ReadonlySet<string>>(new Set());

  /** De ploegen komen uit de data, niet uit een hardgecodeerde lijst. */
  readonly teams = this.gamesService.teams;

  /** Bronnen die niets opleverden; getoond zodat stil ontbreken opvalt. */
  readonly sourceErrors = this.gamesService.sourceErrors;

  readonly isLoading = this.gamesService.isLoading;

  readonly filteredGames: Signal<Game[]> = computed(() => {
    const filters = this.filters();
    const hidden = new Set(filters.deselectedTeams);
    return this.gamesService.games().filter(game =>
      !hidden.has(game.teamId) &&
      (!filters.onlyHomeGames || game.isHomeGame)
    );
  });

  readonly storyGroups: Signal<StoryDayGroup[]> = computed(() => {
    const deselected = this.deselectedGameIds();
    return groupGamesByDate(this.filteredGames().filter(game => !deselected.has(game.id)));
  });

  readonly storySettings = signal<StorySettings>({
    backgroundUrl: null,
    backgroundEnabled: true,
    backgroundSettings: {
      zoom: 110,
      positionX: 50,
      positionY: 50,
      blur: 0,
      brightness: 90,
      contrast: 90,
      saturate: 80,
      overlay: 35
    },
    fillPills: false,
    showLogo: true,
    logoUrl: this.club.logoUrl,
    logoMarginTop: 0,
    logoMarginBottom: 0,
    titleText: '',
    logoPosition: 'center'
  });

  readonly presets: { label: string; values: BackgroundSettings }[] = [
    {
      label: 'Subtle',
      values: { zoom: 110, positionX: 50, positionY: 50, blur: 2, brightness: 95, contrast: 90, saturate: 75, overlay: 45 }
    },
    {
      label: 'Muted',
      values: { zoom: 115, positionX: 50, positionY: 50, blur: 4, brightness: 92, contrast: 85, saturate: 60, overlay: 55 }
    },
    {
      label: 'Punchy',
      values: { zoom: 110, positionX: 50, positionY: 50, blur: 1, brightness: 100, contrast: 105, saturate: 110, overlay: 30 }
    }
  ];

  onFiltersChange(filters: CalFilters) {
    this.filters.set(filters);
    this.gamesService.setDateRange(filters.startDate, filters.endDate);
  }

  onGameSelectionChange(event: { game: Game; selected: boolean }) {
    this.deselectedGameIds.update(current => {
      // Nieuwe Set i.p.v. muteren: een signal vergelijkt op referentie.
      const next = new Set(current);
      if (event.selected) {
        next.delete(event.game.id);
      } else {
        next.add(event.game.id);
      }
      return next;
    });
  }

  goToStep(stepId: number) {
    this.currentStep.set(stepId);
  }

  nextStep() {
    this.currentStep.update(step => Math.min(step + 1, this.steps.length));
  }

  previousStep() {
    this.currentStep.update(step => Math.max(step - 1, 1));
  }
}

function groupGamesByDate(games: readonly Game[]): StoryDayGroup[] {
  const grouped = new Map<string, { date: Date; games: Game[] }>();

  for (const game of games) {
    const date = new Date(game.start.getFullYear(), game.start.getMonth(), game.start.getDate());
    // Lokale datumsleutel; `toISOString()` zou hier naar UTC verschuiven en in
    // de zomertijd op de vorige dag uitkomen.
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

    const existing = grouped.get(key);
    if (existing) {
      existing.games.push(game);
    } else {
      grouped.set(key, { date, games: [game] });
    }
  }

  return [...grouped.values()]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(group => ({
      date: group.date,
      // Binnen een dag op aanvangstijd; dat gebeurde eerder niet.
      games: [...group.games].sort((a, b) => a.start.getTime() - b.start.getTime())
    }));
}
