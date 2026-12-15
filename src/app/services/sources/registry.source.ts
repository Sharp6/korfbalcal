import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CLUB_CONFIG } from '../../models/club-config';
import { Game } from '../../models/game.model';
import { DateRange, GameSource } from './game-source';
import { formatDay, GameDto, TeamSeasonDto, toGames } from './registry-mapping';

/**
 * De korfbal-registry: de ploegen die daar als "ours" aangevinkt staan, met hun
 * wedstrijden. De registry haalt ze elke nacht bij Twizzit op; vriendschappelijke
 * wedstrijden worden er met de hand ingevoerd.
 */
@Injectable({ providedIn: 'root' })
export class RegistrySource implements GameSource {
  readonly id = 'registry';
  readonly label = 'Korfbal-registry';

  private readonly http = inject(HttpClient);
  private readonly club = inject(CLUB_CONFIG);

  fetchGames(range: DateRange): Observable<Game[]> {
    const api = environment.apiBaseUrl;
    return forkJoin({
      // Zonder seizoen: een periode kan over de seizoensgrens lopen.
      teams: this.http.get<TeamSeasonDto[]>(`${api}/team-seasons`, { params: { followed: true } }),
      // Hele dagen, beide grenzen inbegrepen.
      games: this.http.get<GameDto[]>(`${api}/games`, {
        params: { from_day: formatDay(range.start), to_day: formatDay(range.end) }
      })
    }).pipe(map(({ teams, games }) => toGames(games, teams, this.club)));
  }
}
