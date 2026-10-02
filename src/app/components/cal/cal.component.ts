import { Component, inject } from '@angular/core';
import { GamesService } from '../../services/games.service';
import { BehaviorSubject, combineLatest, map, Observable, shareReplay } from 'rxjs';
import { CommonModule } from '@angular/common';
import { StoryPreviewComponent, StoryDayGroup } from '../story-preview/story-preview.component';
import { CalFiltersComponent } from '../cal-filters/cal-filters.component';
import { CalTableComponent } from '../cal-table/cal-table.component';
import { StoryControlsComponent } from '../story-controls/story-controls.component';
import { StoryExportButtonComponent } from '../story-export-button/story-export-button.component';
import { CalFilters } from '../../models/cal-filters.model';
import { Game, TeamOption } from '../../models/game.model';
import { GameSourceError } from '../../services/sources/game-source';
import { BackgroundSettings, StorySettings } from '../../models/story-settings.model';

@Component({
  selector: 'app-cal',
  standalone: true,
  imports: [
    CommonModule,
    CalFiltersComponent,
    CalTableComponent,
    StoryPreviewComponent,
    StoryControlsComponent,
    StoryExportButtonComponent
  ],
  templateUrl: './cal.component.html',
  styleUrl: './cal.component.css'
})
export class CalComponent {
  private readonly gamesService = inject(GamesService);

  currentStep = 1;
  readonly steps = [
    { id: 1, label: 'Wedstrijden kiezen' },
    { id: 2, label: 'Achtergrond' },
    { id: 3, label: 'Downloaden' }
  ];
  readonly displayedColumns: string[] = ['selected', 'title', 'team', 'isHomeGame', 'date', 'time'];

  filters: CalFilters = {
    deselectedTeams: [],
    onlyHomeGames: false,
    startDate: this.gamesService.defaultStartDate,
    endDate: this.gamesService.defaultEndDate
  };

  /**
   * Bron-state. Alles hieronder is afgeleid via `combineLatest`, zodat er geen
   * observables meer worden herschreven bij elke wijziging.
   */
  private readonly filters$ = new BehaviorSubject<CalFilters>(this.filters);
  private readonly deselectedGameIds$ = new BehaviorSubject<ReadonlySet<string>>(new Set());

  /** De ploegen komen uit de data, niet uit een hardgecodeerde lijst. */
  readonly teams$: Observable<TeamOption[]> = this.gamesService.teams$;

  /** Bronnen die niets opleverden; getoond zodat stil ontbreken opvalt. */
  readonly sourceErrors$: Observable<GameSourceError[]> = this.gamesService.sourceErrors$;

  readonly filteredGames$: Observable<Game[]> = combineLatest([
    this.gamesService.games$,
    this.filters$
  ]).pipe(
    map(([games, filters]) => this.applyFilters(games, filters)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly storyGroups$: Observable<StoryDayGroup[]> = combineLatest([
    this.filteredGames$,
    this.deselectedGameIds$
  ]).pipe(
    map(([games, deselected]) => this.groupGamesByDate(games.filter(game => !deselected.has(game.id))))
  );

  /** Alleen nodig om de checkbox-status in de tabel te tekenen. */
  deselectedGameIds: ReadonlySet<string> = new Set();

  storySettings: StorySettings = {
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
    logoUrl: 'https://korfbalcal.vitalcloud.workers.dev/asset/logo.png',
    logoMarginTop: 0,
    logoMarginBottom: 0,
    titleText: '',
    logoPosition: 'center'
  };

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
    this.filters = filters;
    this.gamesService.setDateRange(filters.startDate, filters.endDate);
    this.filters$.next(filters);
  }

  onGameSelectionChange(event: { game: Game; selected: boolean }) {
    // Nieuwe Set i.p.v. muteren: de referentie moet veranderen, anders ziet een
    // kindcomponent de wijziging niet (en met OnPush later al helemaal niet).
    const next = new Set(this.deselectedGameIds);
    if (event.selected) {
      next.delete(event.game.id);
    } else {
      next.add(event.game.id);
    }
    this.deselectedGameIds = next;
    this.deselectedGameIds$.next(next);
  }

  onStorySettingsChange(settings: StorySettings) {
    this.storySettings = settings;
  }

  goToStep(stepId: number) {
    this.currentStep = stepId;
  }

  nextStep() {
    this.currentStep = Math.min(this.currentStep + 1, this.steps.length);
  }

  previousStep() {
    this.currentStep = Math.max(this.currentStep - 1, 1);
  }

  private applyFilters(games: readonly Game[], filters: CalFilters): Game[] {
    const hidden = new Set(filters.deselectedTeams);
    return games.filter(game =>
      !hidden.has(game.teamId) &&
      (!filters.onlyHomeGames || game.isHomeGame)
    );
  }

  private groupGamesByDate(games: readonly Game[]): StoryDayGroup[] {
    const grouped = new Map<string, StoryDayGroup>();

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
        ...group,
        // Binnen een dag op aanvangstijd; dat gebeurde eerder niet.
        games: [...group.games].sort(
          (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
        )
      }));
  }
}
