/** Ploeg-id voor wedstrijden waarvan we onze eigen ploeg niet uit de titel kunnen lezen. */
export const OTHER_TEAM_ID = '__other__';

/** Eén event zoals de Twizzit-kalender het teruggeeft. */
export interface CalendarEventDto {
  id: number;
  eventId: number;
  /** 'YYYY-MM-DD HH:mm:ss' in clubtijd (geen tijdzone-suffix). */
  start: string;
  /** 'YYYY-MM-DD HH:mm' in clubtijd. */
  end: string;
  title: string;
  eventType: number;
  color?: string;
  allDay?: boolean;
  active?: boolean;
}

/** Een wedstrijd zoals de app hem gebruikt. */
export interface Game {
  /** Stabiele sleutel: het `eventId` van de API. */
  readonly id: string;
  /** Titel met de clubnaam ingekort, bv. 'VW A - KWIK A'. */
  readonly title: string;
  /** De onbewerkte API-titel; handig bij het uitzoeken van mapping-problemen. */
  readonly rawTitle: string;
  readonly start: Date;
  readonly end: Date;
  /** 'A', 'B', 'U13', ... of `OTHER_TEAM_ID`. */
  readonly teamId: string;
  /** Wat de gebruiker ziet, bv. 'VW A', 'U13' of 'Overig'. */
  readonly teamLabel: string;
  /** Onze ploeg staat links in de titel. Onbetrouwbaar als `teamId` Overig is. */
  readonly isHomeGame: boolean;
}

/** Een aanvinkbare ploeg in de filters, afgeleid uit de opgehaalde wedstrijden. */
export interface TeamOption {
  readonly id: string;
  readonly label: string;
  /** Aantal wedstrijden in de huidige periode. */
  readonly count: number;
}
