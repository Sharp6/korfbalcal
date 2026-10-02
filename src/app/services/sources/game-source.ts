import { Observable } from 'rxjs';
import { Game } from '../../models/game.model';

export interface DateRange {
  readonly start: Date;
  readonly end: Date;
}

/**
 * Eén herkomst van wedstrijden.
 *
 * `GamesService` kent alleen deze interface en voegt de bronnen samen. Een bron
 * toevoegen of weggooien raakt dus niets anders: de rest van de app ziet
 * uitsluitend `Game[]`.
 */
export interface GameSource {
  /** Stabiele sleutel, gebruikt in foutmeldingen en om een bron te herkennen. */
  readonly id: string;

  /** Hoe de bron in een melding aan de gebruiker heet. */
  readonly label: string;

  /**
   * Wedstrijden binnen de gevraagde periode.
   *
   * Een bron mag falen zonder de andere bronnen mee te nemen: `GamesService`
   * vangt de fout op, meldt hem apart en gaat verder met wat er wel is.
   */
  fetchGames(range: DateRange): Observable<Game[]>;
}

export interface GameSourceError {
  readonly sourceId: string;
  readonly sourceLabel: string;
  readonly message: string;
}
