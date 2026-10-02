export interface CalFilters {
  /**
   * Ploeg-id's die de gebruiker heeft uitgevinkt. Een lege lijst betekent dus
   * "alle ploegen" -- bewust zo, want de ploegenlijst wordt pas bekend als de
   * kalender is opgehaald. Met een lijst van *geselecteerde* ploegen zou er bij
   * het opstarten niets te zien zijn, en zou een nieuwe ploeg stil wegvallen.
   */
  deselectedTeams: string[];
  onlyHomeGames: boolean;
  startDate: Date;
  endDate: Date;
}
