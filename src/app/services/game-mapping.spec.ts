import { VOORWAARTS_CONFIG } from '../models/club-config';
import { CalendarEventDto, OTHER_TEAM_ID } from '../models/game.model';
import {
  buildAliasPattern,
  deriveTeamOptions,
  mapEventToGame,
  mapEventsToGames,
  normalizeTitle,
  parseLocalDateTime,
  splitSides
} from './game-mapping';

const config = VOORWAARTS_CONFIG;
const pattern = buildAliasPattern(config.titleAliases);

/** Titels zoals ze echt uit de Twizzit-kalender komen. */
function event(title: string, overrides: Partial<CalendarEventDto> = {}): CalendarEventDto {
  return {
    id: 1,
    eventId: 1,
    start: '2026-09-05 15:00:00',
    end: '2026-09-05 16:30',
    title,
    eventType: 3,
    ...overrides
  };
}

describe('buildAliasPattern', () => {
  it('matcht de volledige clubnaam', () => {
    expect(pattern.test('VOORWAARTS A')).toBe(true);
  });

  it('matcht de korte varianten', () => {
    expect(pattern.test('VOORW A')).toBe(true);
    expect(pattern.test('VW A')).toBe(true);
  });

  it('matcht NIET binnen een tegenstandernaam die de alias bevat', () => {
    // Dit is waarom er \b om het patroon staat: 'KVW' bevat 'VW'.
    expect(pattern.test('KVW')).toBe(false);
  });
});

describe('normalizeTitle', () => {
  it('kort VOORWAARTS in zonder resten achter te laten', () => {
    // De oude code deed replace('VOORW','VW') en maakte hier 'VWAARTS A' van.
    expect(normalizeTitle('VOORWAARTS A - KWIK A', pattern, config.displayName))
      .toBe('VW A - KWIK A');
  });

  it('vervangt alle voorkomens, niet alleen het eerste', () => {
    expect(normalizeTitle('VOORWAARTS A - VOORWAARTS B', pattern, config.displayName))
      .toBe('VW A - VW B');
  });
});

describe('parseLocalDateTime', () => {
  it('leest het API-formaat met seconden als clubtijd', () => {
    const date = parseLocalDateTime('2026-09-05 15:00:00')!;
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(8);
    expect(date.getDate()).toBe(5);
    expect(date.getHours()).toBe(15);
  });

  it('leest het API-formaat zonder seconden', () => {
    expect(parseLocalDateTime('2026-09-05 16:30')!.getMinutes()).toBe(30);
  });

  it('geeft null bij onbruikbare invoer in plaats van een Invalid Date', () => {
    expect(parseLocalDateTime('zomaar wat')).toBeNull();
    expect(parseLocalDateTime('')).toBeNull();
  });
});

describe('splitSides', () => {
  it('splitst op het scheidingsteken met spaties', () => {
    expect(splitSides('VW A - KWIK A')).toEqual(['VW A', 'KWIK A']);
  });

  it('laat koppeltekens binnen een naam staan', () => {
    expect(splitSides('BORGERHOUT/GW U13 A - VOORWAARTS U13 B'))
      .toEqual(['BORGERHOUT/GW U13 A', 'VOORWAARTS U13 B']);
  });
});

describe('mapEventToGame — ploeg afleiden', () => {
  it('herkent de kern thuis', () => {
    const game = mapEventToGame(event('VOORWAARTS A - KWIK A'), config)!;
    expect(game.teamId).toBe('A');
    expect(game.teamLabel).toBe('VW A');
    expect(game.isHomeGame).toBe(true);
  });

  it('herkent de kern uit', () => {
    const game = mapEventToGame(event('AKC/LUMA B - VOORWAARTS B'), config)!;
    expect(game.teamId).toBe('B');
    expect(game.isHomeGame).toBe(false);
  });

  it('vat jeugd samen op leeftijdsniveau, los van A/B of kleur', () => {
    expect(mapEventToGame(event('VOORWAARTS U17 A - RIJKO U17 B'), config)!.teamId).toBe('U17');
    expect(mapEventToGame(event('FLORIANT U17 B - VOORWAARTS U17 B'), config)!.teamId).toBe('U17');
    expect(mapEventToGame(event('VOORWAARTS GROEN U11 - CATBA U11 A'), config)!.teamId).toBe('U11');
    expect(mapEventToGame(event('VOORWAARTS WIT U11 - VOSKO U11 A'), config)!.teamId).toBe('U11');
  });

  it('herkent onze ploeg ook als de clubnaam ontbreekt', () => {
    // Slordig ingevoerd: onze kant is dan de kale leeftijdscategorie.
    expect(mapEventToGame(event('Minerva/Scaldis - U19'), config)!.teamId).toBe('U19');
    expect(mapEventToGame(event('Sikopi U13 - U13'), config)!.teamId).toBe('U13');
  });

  it('kiest de kale kant, niet de leeftijd van de tegenstander', () => {
    const game = mapEventToGame(event('ASKC U19 - U17'), config)!;
    expect(game.teamId).toBe('U17');
    expect(game.isHomeGame).toBe(false);
  });

  it('markeert een kale eigen ploeg links als thuiswedstrijd', () => {
    // De oude startsWith('VOORW')-logica noemde dit onterecht een uitwedstrijd.
    expect(mapEventToGame(event('U13 - Vobako U13A'), config)!.isHomeGame).toBe(true);
  });

  it('zet een onbekende ploeg in de Overig-bucket in plaats van hem weg te gooien', () => {
    const game = mapEventToGame(event('Putse - KVW'), config)!;
    expect(game.teamId).toBe(OTHER_TEAM_ID);
    expect(game.teamLabel).toBe('Overig');
    expect(game.isHomeGame).toBe(false);
  });

  it('bewaart de onbewerkte titel', () => {
    expect(mapEventToGame(event('VOORWAARTS A - KWIK A'), config)!.rawTitle)
      .toBe('VOORWAARTS A - KWIK A');
  });

  it('gebruikt het eventId als stabiele sleutel', () => {
    expect(mapEventToGame(event('VOORWAARTS A - KWIK A', { eventId: 40519274 }), config)!.id)
      .toBe('40519274');
  });

  it('negeert niet-wedstrijden', () => {
    expect(mapEventToGame(event('U17 - Veldtraining', { eventType: 2 }), config)).toBeNull();
  });

  it('negeert een event met een onleesbare datum', () => {
    expect(mapEventToGame(event('VOORWAARTS A - KWIK A', { start: 'onzin' }), config)).toBeNull();
  });
});

describe('mapEventsToGames', () => {
  it('is puur: dezelfde invoer twee keer mappen geeft hetzelfde resultaat', () => {
    // De oude mapping muteerde de API-objecten, waardoor een tweede abonnee
    // over al ingekorte titels liep en de ploeg niet meer kon matchen.
    const events = [event('VOORWAARTS A - KWIK A')];
    const first = mapEventsToGames(events, config);
    const second = mapEventsToGames(events, config);
    expect(second).toEqual(first);
    expect(events[0].title).toBe('VOORWAARTS A - KWIK A');
  });

  it('sorteert op aanvangstijd', () => {
    const games = mapEventsToGames([
      event('VOORWAARTS B - KWIK B', { eventId: 2, start: '2026-09-05 17:00:00' }),
      event('VOORWAARTS A - KWIK A', { eventId: 1, start: '2026-09-05 15:00:00' })
    ], config);
    expect(games.map(g => g.id)).toEqual(['1', '2']);
  });

  it('overleeft een lege of onverwachte respons', () => {
    expect(mapEventsToGames([], config)).toEqual([]);
    expect(mapEventsToGames(null as unknown as CalendarEventDto[], config)).toEqual([]);
  });
});

describe('deriveTeamOptions', () => {
  const games = mapEventsToGames([
    event('VOORWAARTS U13 A - VERDE U13 A', { eventId: 1 }),
    event('Sikopi U13 - U13', { eventId: 2 }),
    event('VOORWAARTS A - KWIK A', { eventId: 3 }),
    event('Putse - KVW', { eventId: 4 }),
    event('Minerva/Scaldis - U19', { eventId: 5 })
  ], config);

  it('leidt de ploegen uit de wedstrijden af', () => {
    expect(deriveTeamOptions(games).map(t => t.id)).toEqual(['A', 'U13', 'U19', OTHER_TEAM_ID]);
  });

  it('zet de kern eerst, dan jeugd op leeftijd, Overig laatst', () => {
    expect(deriveTeamOptions(games).map(t => t.label))
      .toEqual(['VW A', 'U13', 'U19', 'Overig']);
  });

  it('telt de wedstrijden per ploeg', () => {
    const u13 = deriveTeamOptions(games).find(t => t.id === 'U13')!;
    expect(u13.count).toBe(2);
  });
});

describe('deriveTeamOptions — ploegen uit een extra bron', () => {
  it('zet ze na de eigen jeugd maar voor Overig', () => {
    const games = [
      { teamId: 'A', teamLabel: 'VW A' },
      { teamId: 'U13', teamLabel: 'U13' },
      { teamId: 'EDEGEM A', teamLabel: 'Edegem A' },
      { teamId: OTHER_TEAM_ID, teamLabel: 'Overig' }
    ].map((partial, index) => ({
      ...partial,
      id: String(index),
      title: 't',
      rawTitle: 't',
      start: new Date(2026, 8, 5),
      end: new Date(2026, 8, 5),
      isHomeGame: true
    }));

    expect(deriveTeamOptions(games).map(t => t.label))
      .toEqual(['VW A', 'U13', 'Edegem A', 'Overig']);
  });
});
