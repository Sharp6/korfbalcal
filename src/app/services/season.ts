/**
 * Het korfbalseizoen, als één begrip voor de hele app.
 *
 * Nodig omdat een seizoen over de jaargrens loopt. Zonder dit begrip rekende de
 * ene helft van de app met een kalenderjaar (standaardperiode tot 31 december,
 * waardoor de voorjaarshelft stil wegviel) en de andere helft met een seizoen
 * (het jaartal dat de reeks-pagina niet meegeeft). Dat zijn twee verschillende
 * antwoorden op dezelfde vraag.
 *
 * Puur en zonder Angular, dus testbaar.
 */

/** Augustus: wedstrijden vanaf deze maand horen bij het seizoen dat dan begint. */
export const SEASON_BOUNDARY_MONTH = 8;

export interface Season {
  /** 2026 voor seizoen 2026-2027. */
  readonly startYear: number;
  /** '2026-2027', voor weergave. */
  readonly label: string;
  /** Eerste moment van het seizoen: 1 augustus van `startYear`. */
  readonly start: Date;
  /** Laatste moment: 31 juli van het jaar erna. */
  readonly end: Date;
}

/** In welk seizoen valt deze datum? Maart 2027 hoort bij seizoen 2026-2027. */
export function seasonStartYearFor(date: Date, boundaryMonth: number = SEASON_BOUNDARY_MONTH): number {
  return date.getMonth() + 1 >= boundaryMonth ? date.getFullYear() : date.getFullYear() - 1;
}

export function seasonFor(date: Date, boundaryMonth: number = SEASON_BOUNDARY_MONTH): Season {
  const startYear = seasonStartYearFor(date, boundaryMonth);
  return {
    startYear,
    label: `${startYear}-${startYear + 1}`,
    start: new Date(startYear, boundaryMonth - 1, 1, 0, 0, 0),
    // Laatste moment vóór de grensmaand van het volgende seizoen.
    end: new Date(startYear + 1, boundaryMonth - 1, 0, 23, 59, 59)
  };
}

/**
 * Het jaartal bij een dag/maand zonder jaar, binnen een bekend seizoen.
 * De reeks-pagina van Twizzit toont '26/09' en '14/03' zonder jaartal.
 */
export function resolveYearInSeason(
  month: number,
  seasonStartYear: number,
  boundaryMonth: number = SEASON_BOUNDARY_MONTH
): number {
  return month >= boundaryMonth ? seasonStartYear : seasonStartYear + 1;
}
