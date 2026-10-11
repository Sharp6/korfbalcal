import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CLUB_CONFIG } from '../../models/club-config';
import { CalendarEventDto, Game } from '../../models/game.model';
import { mapEventsToGames } from './calendar-parsing';
import { DateRange, GameSource } from './game-source';

/**
 * De kalenderwidget van de club zelf (Twizzit, JSON).
 *
 * Dit is de hoofdbron: alles van Kon. K.C. Voorwaarts (club 109) komt hier
 * vandaan, met echte datums en tijden.
 */
@Injectable({ providedIn: 'root' })
export class CalendarWidgetSource implements GameSource {
  readonly id = 'calendar';
  readonly label = 'Clubkalender';

  private readonly http = inject(HttpClient);
  private readonly club = inject(CLUB_CONFIG);
  private readonly apiUrl = `${environment.apiBaseUrl}/ajax/calendar/events`;

  fetchGames(range: DateRange): Observable<Game[]> {
    // Bewust x-www-form-urlencoded: dat is een "simple request" en ontsnapt zo
    // aan een CORS-preflight.
    const body = new URLSearchParams({
      languageId: '2',
      view: 'website',
      'widget-settings-id': this.club.widgetSettingsId,
      'filter-search': '',
      'fc-start': formatDateTime(range.start),
      'fc-end': formatDateTime(range.end)
    }).toString();

    return this.http
      .post<CalendarEventDto[]>(this.apiUrl, body, {
        headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' }
      })
      .pipe(map(events => mapEventsToGames(events, this.club)));
  }
}

function formatDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
