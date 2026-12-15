/**
 * Wat voor soort ploeg dit is. Bepaalt de volgorde in de filterlijst, en maakt
 * expliciet wat anders uit de naam teruggeraden zou moeten worden.
 */
export type TeamKind =
  /** De eigen kern: A, B, ... */
  | 'kern'
  /** Eigen jeugd: U11 t/m U19. */
  | 'jeugd'
  /** Een ploeg van een andere club die we ook volgen, bv. de nevenclub Edegem. */
  | 'extern';

/** Een wedstrijd zoals de app hem gebruikt. */
export interface Game {
  /** Stabiele sleutel: het id in de registry. */
  readonly id: string;
  /** Titel met onze clubnaam ingekort, bv. 'VW A - KWIK A'. */
  readonly title: string;
  /** De speeldag, om middernacht. */
  readonly day: Date;
  /** Aanvangstijd, of `null` zolang die niet vastligt. */
  readonly start: Date | null;
  /** De ploeg in de registry; blijft over de seizoenen heen dezelfde. */
  readonly teamId: string;
  /** Wat de gebruiker ziet, bv. 'VW A', 'U13 A' of 'Edegem A'. */
  readonly teamLabel: string;
  readonly teamKind: TeamKind;
  readonly isHomeGame: boolean;
}

/** Op speeldag en aanvangstijd; zonder aanvangstijd achteraan die dag. */
export function compareGames(a: Game, b: Game): number {
  return a.day.getTime() - b.day.getTime() ||
    (a.start?.getTime() ?? Infinity) - (b.start?.getTime() ?? Infinity) || 0;
}

/** Een aanvinkbare ploeg in de filters, afgeleid uit de opgehaalde wedstrijden. */
export interface TeamOption {
  readonly id: string;
  readonly label: string;
  readonly kind: TeamKind;
  /** Aantal wedstrijden in de huidige periode. */
  readonly count: number;
}
