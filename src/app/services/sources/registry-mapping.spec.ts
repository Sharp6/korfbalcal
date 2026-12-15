import { VOORWAARTS_CONFIG } from '../../models/club-config';
import { formatDay, GameDto, TeamSeasonDto, toGames } from './registry-mapping';

const VOORWAARTS = { name: 'Voorwaarts', short_name: 'VW' };
const EDEGEM = { name: 'KC Edegem/Voorwaarts', short_name: null };

function team(
  id: string, display_name: string, organisation: TeamSeasonDto['team']['organisation'] = VOORWAARTS,
  kind: 'club' | 'selection' = 'club'
): TeamSeasonDto {
  return { id, display_name, team: { id: `team-${id}`, kind, organisation } };
}

const FOLLOWED = [
  team('vw-a', 'Voorwaarts A'),
  team('u13-a', 'U13 A'),
  team('edegem-a', 'Edegem A', EDEGEM),
  team('antwerpen', 'Antwerpen U13', { name: 'KBKB', short_name: null }, 'selection')
];

function side(name: string, teamSeasonId: string | null = null) {
  return { name, team_season: teamSeasonId ? { id: teamSeasonId } : null };
}

function game(values: Partial<GameDto> = {}): GameDto {
  return {
    id: 'g1', day: '2026-12-20', kickoff: '12:45:00',
    home: side('VOORWAARTS U13 A', 'u13-a'), away: side('BOECKENBERG U13 A', 'boeck'),
    ...values
  };
}

const map = (...games: GameDto[]) => toGames(games, FOLLOWED, VOORWAARTS_CONFIG);

describe('toGames', () => {
  it('zet een thuiswedstrijd om, met dag en uur in lokale tijd', () => {
    expect(map(game())).toEqual([{
      id: 'g1',
      title: 'VW U13 A - BOECKENBERG U13 A',
      day: new Date(2026, 11, 20),
      start: new Date(2026, 11, 20, 12, 45),
      teamId: 'team-u13-a',
      teamLabel: 'U13 A',
      teamKind: 'jeugd',
      isHomeGame: true
    }]);
  });

  it('herkent onze ploeg ook op verplaatsing', () => {
    const [result] = map(game({ home: side('KWIK A', 'kwik'), away: side('VOORWAARTS A', 'vw-a') }));
    expect(result.title).toBe('KWIK A - VW A');
    expect(result.teamLabel).toBe('VW A');
    expect(result.teamKind).toBe('kern');
    expect(result.isHomeGame).toBe(false);
  });

  it('toont Edegem onder de naam uit de registry, als ploeg van een andere club', () => {
    const [result] = map(game({ home: side('EDEGEM/VOORWAARTS A', 'edegem-a'), away: side('AGO AALST 1 A') }));
    expect(result.title).toBe('Edegem A - AGO AALST 1 A');
    expect(result.teamKind).toBe('extern');
  });

  it('laat het uur leeg zolang het niet vastligt, in plaats van 00:00', () => {
    expect(map(game({ kickoff: null }))[0].start).toBeNull();
  });

  it('laat wedstrijden zonder een van onze ploegen weg', () => {
    expect(map(game({ home: side('KCBJ U17 A', 'kcbj'), away: side('FLORIANT U17 A') }))).toEqual([]);
  });

  it('laat selecties weg, ook als ze gevolgd worden', () => {
    expect(map(game({ home: side('Antwerpen U13', 'antwerpen'), away: side('Kempen U13') }))).toEqual([]);
  });

  it('telt een onderlinge wedstrijd één keer, voor de thuisploeg', () => {
    const results = map(game({ home: side('x', 'vw-a'), away: side('y', 'edegem-a') }));
    expect(results.map(r => [r.title, r.teamLabel])).toEqual([['VW A - Edegem A', 'VW A']]);
  });

  it('sorteert op dag en uur, zonder uur achteraan die dag', () => {
    const results = map(
      game({ id: 'onbekend', kickoff: null }),
      game({ id: 'later', day: '2026-12-21', kickoff: '09:00:00' }),
      game({ id: 'middag' }),
      game({ id: 'ochtend', kickoff: '09:15:00' })
    );
    expect(results.map(r => r.id)).toEqual(['ochtend', 'middag', 'onbekend', 'later']);
  });
});

describe('formatDay', () => {
  it('geeft de lokale dag, ook vlak na middernacht en vlak ervoor', () => {
    expect(formatDay(new Date(2027, 0, 2, 0, 0))).toBe('2027-01-02');
    expect(formatDay(new Date(2027, 6, 31, 23, 59, 59))).toBe('2027-07-31');
  });
});
