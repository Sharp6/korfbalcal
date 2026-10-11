/** Ploeg-id voor wedstrijden waarvan we onze eigen ploeg niet uit de titel kunnen lezen. */
export const OTHER_TEAM_ID = '__other__';

/**
 * Wat voor soort ploeg dit is. Bepaalt de volgorde in de filterlijst, en maakt
 * expliciet wat eerder impliciet in de vorm van het id zat ('A' tegenover 'U13'
 * tegenover 'EDEGEM A'). De mapper weet dit al; zonder dit veld moest de
 * sortering het met reguliere expressies terugraden.
 */
export type TeamKind =
  /** De eigen kern: A, B, ... */
  | 'kern'
  /** Eigen jeugd, op leeftijdscategorie: U11 t/m U19. */
  | 'jeugd'
  /** Een ploeg uit een extra bron, bv. de nevenclub Edegem. */
  | 'extern'
  /** Ploeg niet uit de titel af te leiden. */
  | 'onbekend';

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
  /** 'A', 'U13', 'EDEGEM A', ... of `OTHER_TEAM_ID`. */
  readonly teamId: string;
  /** Wat de gebruiker ziet, bv. 'VW A', 'U13', 'Edegem A' of 'Overig'. */
  readonly teamLabel: string;
  readonly teamKind: TeamKind;
  /** Onze ploeg staat links in de titel. Onbetrouwbaar als `teamKind` 'onbekend' is. */
  readonly isHomeGame: boolean;
}

/** Een aanvinkbare ploeg in de filters, afgeleid uit de opgehaalde wedstrijden. */
export interface TeamOption {
  readonly id: string;
  readonly label: string;
  readonly kind: TeamKind;
  /** Aantal wedstrijden in de huidige periode. */
  readonly count: number;
}
