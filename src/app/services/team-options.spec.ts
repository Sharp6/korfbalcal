import { Game, OTHER_TEAM_ID, TeamKind } from '../models/game.model';
import { deriveTeamOptions } from './team-options';

function game(teamId: string, teamLabel: string, teamKind: TeamKind, index = 0): Game {
  return {
    id: `${teamId}-${index}`,
    title: 't',
    rawTitle: 't',
    start: new Date(2026, 8, 5),
    end: new Date(2026, 8, 5),
    teamId,
    teamLabel,
    teamKind,
    isHomeGame: true
  };
}

describe('deriveTeamOptions', () => {
  it('leidt de ploegen uit de wedstrijden af', () => {
    const options = deriveTeamOptions([
      game('A', 'VW A', 'kern'),
      game('U13', 'U13', 'jeugd')
    ]);
    expect(options.map(o => o.id)).toEqual(['A', 'U13']);
  });

  it('telt de wedstrijden per ploeg', () => {
    const options = deriveTeamOptions([
      game('U13', 'U13', 'jeugd', 1),
      game('U13', 'U13', 'jeugd', 2),
      game('A', 'VW A', 'kern')
    ]);
    expect(options.find(o => o.id === 'U13')!.count).toBe(2);
  });

  it('sorteert op soort: kern, jeugd, extern, overig', () => {
    const options = deriveTeamOptions([
      game(OTHER_TEAM_ID, 'Overig', 'onbekend'),
      game('EDEGEM A', 'Edegem A', 'extern'),
      game('U13', 'U13', 'jeugd'),
      game('A', 'VW A', 'kern')
    ]);
    expect(options.map(o => o.label)).toEqual(['VW A', 'U13', 'Edegem A', 'Overig']);
  });

  it('zet de jeugd op leeftijd, niet alfabetisch', () => {
    // Alfabetisch zou 'U11' < 'U15' < 'U9' geven; numeriek sorteren lost dat op.
    const options = deriveTeamOptions([
      game('U15', 'U15', 'jeugd'),
      game('U9', 'U9', 'jeugd'),
      game('U11', 'U11', 'jeugd')
    ]);
    expect(options.map(o => o.label)).toEqual(['U9', 'U11', 'U15']);
  });

  it('geeft de soort door, zodat de UI er niet naar hoeft te raden', () => {
    const [option] = deriveTeamOptions([game('EDEGEM A', 'Edegem A', 'extern')]);
    expect(option.kind).toBe('extern');
  });

  it('overleeft een lege lijst', () => {
    expect(deriveTeamOptions([])).toEqual([]);
  });
});
