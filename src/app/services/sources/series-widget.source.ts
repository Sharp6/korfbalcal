import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Game } from '../../models/game.model';
import { SERIES_SOURCE_CONFIG, SeriesConfig } from '../../models/series-source.config';
import { switchMap } from 'rxjs';
import { DateRange, GameSource } from './game-source';

interface SeriesResult {
  readonly ok: boolean;
  readonly seriesLabel: string;
  readonly games: Game[];
}
import { SEASON_BOUNDARY_MONTH, seasonStartYearFor } from '../season';
import { parseSeriesGames } from './series-parsing';

/**
 * Wedstrijden uit de competitiereeksen van de bond (Twizzit rankingwidget, HTML).
 *
 * TIJDELIJKE BRON -- zie `series-source.config.ts` voor het waarom en voor hoe
 * je hem weghaalt.
 *
 * Twee beperkingen die je moet kennen:
 *
 * 1. De reeks-pagina geeft een rollend venster van ongeveer twintig
 *    wedstrijden rond vandaag, niet het volledige seizoen. Paginering bestaat
 *    niet (`?page`, `?limit`, `?offset` en `?all` geven alle vier hetzelfde).
 *    Een ver vooruit gekozen periode levert hier dus minder op dan bij de
 *    clubkalender.
 * 2. De datums bevatten geen jaartal; dat wordt afgeleid uit de seizoensgrens.
 */
@Injectable({ providedIn: 'root' })
export class SeriesWidgetSource implements GameSource {
  readonly id = 'series';
  readonly label = 'Competitiereeksen (Edegem)';

  private readonly http = inject(HttpClient);
  private readonly config = inject(SERIES_SOURCE_CONFIG);

  fetchGames(range: DateRange): Observable<Game[]> {
    if (!this.config.enabled || this.config.series.length === 0) {
      return of([]);
    }

    // Hetzelfde seizoensbegrip als de standaardperiode in GamesService.
    const seasonStartYear = seasonStartYearFor(new Date());

    const perSeries = this.config.series.map(series =>
      this.fetchSeries(series, seasonStartYear)
    );

    return forkJoin(perSeries).pipe(
      switchMap(results => {
        const failed = results.filter(result => !result.ok);
        // Valt alles weg, dan is de bron zelf onbereikbaar -- vrijwel altijd een
        // ontbrekende proxyregel. Dat moet de gebruiker zien, niet stil minder
        // wedstrijden. Faalt er maar een deel, dan is de rest nog bruikbaar.
        if (failed.length === results.length) {
          return throwError(() => new Error(
            `geen van de ${results.length} reeksen kon opgehaald worden ` +
            `(${environment.seriesApiBaseUrl} bereikbaar?)`
          ));
        }
        if (failed.length > 0) {
          console.warn(
            `[${this.id}] ${failed.length} van ${results.length} reeksen niet opgehaald:`,
            failed.map(result => result.seriesLabel).join(', ')
          );
        }
        return of(results.flatMap(result => result.games));
      }),
      map(games => dedupeById(games)),
      // De reeks-pagina filtert niet op periode, dus dat gebeurt hier.
      map(games => games.filter(game => game.start >= range.start && game.start <= range.end)),
      map(games => [...games].sort((a, b) => a.start.getTime() - b.start.getTime()))
    );
  }

  private fetchSeries(series: SeriesConfig, seasonStartYear: number): Observable<SeriesResult> {
    const url = `${environment.seriesApiBaseUrl}/ajax/ranking/widget/series/${series.seriesId}/games`;

    return this.http.get(url, { responseType: 'text' }).pipe(
      map(html => ({
        ok: true,
        seriesLabel: series.seriesLabel,
        games: parseSeriesGames(html, series, {
          seasonStartYear,
          boundaryMonth: SEASON_BOUNDARY_MONTH,
          durationMinutes: this.config.defaultDurationMinutes
        })
      } as SeriesResult)),
      // Eén onbereikbare reeks mag de andere niet meenemen, maar hij wordt wel
      // als mislukt gemeld -- zie hierboven.
      catchError(() => of<SeriesResult>({ ok: false, seriesLabel: series.seriesLabel, games: [] }))
    );
  }
}

/**
 * Dezelfde ploeg kan in twee reeksen staan (competitie en beker), en zou later
 * ook in de clubkalender kunnen opduiken. Het Twizzit-event-id is leidend.
 */
function dedupeById(games: readonly Game[]): Game[] {
  const byId = new Map<string, Game>();
  for (const game of games) {
    if (!byId.has(game.id)) {
      byId.set(game.id, game);
    }
  }
  return [...byId.values()];
}
