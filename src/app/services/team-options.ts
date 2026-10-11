import { Game, TeamKind, TeamOption } from '../models/game.model';

/**
 * De ploegenlijst voor de filters, afgeleid uit de wedstrijden zelf -- ongeacht
 * uit welke bron ze komen. Een nieuwe ploeg (een C-kern, een U21) verschijnt dus
 * automatisch, zonder codewijziging.
 *
 * Dit is het enige stukje mapping dat over de bronnen heen gedeeld wordt; de
 * bron-specifieke mapping staat per bron in `sources/`.
 */

/** Eigen kern eerst, dan eigen jeugd, dan extra bronnen, en Overig altijd laatst. */
const KIND_ORDER: Record<TeamKind, number> = {
  kern: 0,
  jeugd: 1,
  extern: 2,
  onbekend: 3
};

export function deriveTeamOptions(games: readonly Game[]): TeamOption[] {
  const byId = new Map<string, { label: string; kind: TeamKind; count: number }>();

  for (const game of games) {
    const existing = byId.get(game.teamId);
    if (existing) {
      existing.count++;
    } else {
      byId.set(game.teamId, { label: game.teamLabel, kind: game.teamKind, count: 1 });
    }
  }

  return [...byId.entries()]
    .map(([id, entry]) => ({ id, label: entry.label, kind: entry.kind, count: entry.count }))
    .sort((a, b) =>
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      // `numeric` zet U11 vóór U13 vóór U19 zonder het getal eruit te hoeven lezen.
      a.label.localeCompare(b.label, 'nl', { numeric: true })
    );
}
