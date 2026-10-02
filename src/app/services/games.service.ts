import { inject, Injectable, InjectionToken } from '@angular/core';
import {
  BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map,
  Observable, of, shareReplay, switchMap
} from 'rxjs';
import { Game, TeamOption } from '../models/game.model';
import { deriveTeamOptions } from './game-mapping';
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

  readonly defaultStartDate = new Date();
  readonly defaultEndDate = new Date(new Date().getFullYear(), 11, 31, 23, 59);

  private readonly dateRange$ = new BehaviorSubject<DateRange>({
    start: this.defaultStartDate,
    end: this.defaultEndDate
  });

  private readonly results$: Observable<SourceResult[]> = this.dateRange$.pipe(
    distinctUntilChanged((prev, next) =>
      prev.start.getTime() === next.start.getTime() &&
      prev.end.getTime() === next.end.getTime()
    ),
    switchMap(range => combineLatest(this.sources.map(source => this.load(source, range)))),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  /** Alle wedstrijden, uit alle bronnen, gesorteerd op aanvangstijd. */
  readonly games$: Observable<Game[]> = this.results$.pipe(
    map(results => dedupeById(results.flatMap(result => result.games))),
    map(games => [...games].sort((a, b) => a.start.getTime() - b.start.getTime())),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  /** De ploegen die in de huidige periode daadwerkelijk voorkomen. */
  readonly teams$: Observable<TeamOption[]> = this.games$.pipe(
    map(games => deriveTeamOptions(games)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  /**
   * Bronnen die deze keer niets opleverden. De app blijft werken op wat er wel
   * is; dit is bedoeld om dat eerlijk te tonen in plaats van stil minder
   * wedstrijden te laten zien.
   */
  readonly sourceErrors$: Observable<GameSourceError[]> = this.results$.pipe(
    map(results => results.map(result => result.error).filter((e): e is GameSourceError => e !== null)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  setDateRange(start: Date, end: Date): void {
    this.dateRange$.next({ start, end });
  }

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
