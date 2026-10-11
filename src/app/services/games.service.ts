import { computed, inject, Injectable, InjectionToken, signal, Signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, Observable, of } from 'rxjs';
import { Game, TeamOption } from '../models/game.model';
import { seasonFor } from './season';
import { deriveTeamOptions } from './team-options';
import { DateRange, GameSource, GameSourceError } from './sources/game-source';

/**
 * De bronnen waaruit de wedstrijden komen, in volgorde van belangrijkheid.
 * Een bron toevoegen of weghalen gebeurt hier en nergens anders.
 */
export const GAME_SOURCES = new InjectionToken<GameSource[]>('GAME_SOURCES');

interface SourceResult {
  readonly games: Game[];
  readonly error: GameSourceError | null;
}

@Injectable({
  providedIn: 'root'
})
export class GamesService {
  private readonly sources = inject(GAME_SOURCES);

  /**
   * Standaard het lopende seizoen, van vandaag tot het einde ervan.
   *
   * Stond hier eerder als 31 december van het kalenderjaar -- waardoor de
   * voorjaarshelft van het seizoen stil buiten beeld viel.
   */
  private readonly season = seasonFor(new Date());
  readonly defaultStartDate = new Date();
  readonly defaultEndDate = this.season.end;

  /** Bv. '2026-2027'. */
  readonly seasonLabel = this.season.label;

  /**
   * De gevraagde periode. De eigen `equal` doet wat `distinctUntilChanged`
   * eerder deed: twee Date-objecten met dezelfde tijd zijn nooit `===`, dus
   * zonder dit zou elke set opnieuw ophalen.
   */
  private readonly dateRange = signal<DateRange>(
    { start: this.defaultStartDate, end: this.defaultEndDate },
    {
      equal: (a, b) =>
        a.start.getTime() === b.start.getTime() && a.end.getTime() === b.end.getTime()
    }
  );

  /**
   * `rxResource` vervangt de keten van BehaviorSubject -> switchMap ->
   * shareReplay: het volgt het request-signaal, annuleert een lopende aanvraag
   * bij een nieuwe periode, en levert waarde, laadtoestand en fout als signalen.
   *
   * Let op: experimenteel in Angular 19. Bij een upgrade naar 20 heet `request`
   * voortaan `params` -- dat is de enige plek die dan moet wijzigen.
   */
  private readonly results = rxResource<SourceResult[], DateRange>({
    request: () => this.dateRange(),
    loader: ({ request }) => this.loadAll(request),
    defaultValue: []
  });

  /** Of er op dit moment opgehaald wordt. */
  readonly isLoading: Signal<boolean> = this.results.isLoading;

  /** Alle wedstrijden, uit alle bronnen, gesorteerd op aanvangstijd. */
  readonly games: Signal<Game[]> = computed(() => {
    const games = dedupeById(this.results.value().flatMap(result => result.games));
    return [...games].sort((a, b) => a.start.getTime() - b.start.getTime());
  });

  /** De ploegen die in de huidige periode daadwerkelijk voorkomen. */
  readonly teams: Signal<TeamOption[]> = computed(() => deriveTeamOptions(this.games()));

  /**
   * Bronnen die deze keer niets opleverden. De app blijft werken op wat er wel
   * is; dit is bedoeld om dat eerlijk te tonen in plaats van stil minder
   * wedstrijden te laten zien.
   */
  readonly sourceErrors: Signal<GameSourceError[]> = computed(() =>
    this.results.value()
      .map(result => result.error)
      .filter((error): error is GameSourceError => error !== null)
  );

  setDateRange(start: Date, end: Date): void {
    this.dateRange.set({ start, end });
  }

  private loadAll(range: DateRange): Observable<SourceResult[]> {
    if (this.sources.length === 0) {
      return of([]);
    }
    return combineLatest(this.sources.map(source => this.load(source, range)));
  }

  /** HttpClient blijft Observables leveren; dit is de enige plek die dat nog ziet. */
  private load(source: GameSource, range: DateRange): Observable<SourceResult> {
    return source.fetchGames(range).pipe(
      map(games => ({ games, error: null } as SourceResult)),
      catchError(error => of<SourceResult>({
        games: [],
        error: {
          sourceId: source.id,
          sourceLabel: source.label,
          message: error?.message ?? 'onbekende fout'
        }
      }))
    );
  }
}

/** Het Twizzit-event-id is leidend als een wedstrijd in twee bronnen opduikt. */
function dedupeById(games: readonly Game[]): Game[] {
  const byId = new Map<string, Game>();
  for (const game of games) {
    if (!byId.has(game.id)) {
      byId.set(game.id, game);
    }
  }
  return [...byId.values()];
}
