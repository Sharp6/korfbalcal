import { SeriesConfig } from '../../models/series-source.config';
import {
  parseSeriesFragment,
  parseSeriesGames,
  resolveYear,
  seasonStartYearFor,
  toGame,
  toStartDate
} from './series-parsing';

/** Letterlijk overgenomen uit een echte respons van serie 213415. */
function gameBlock(opts: {
  id?: string; date?: string; time?: string; title?: string; score?: string | null;
} = {}): string {
  const { id = '41664694', date = '27/09', time = '15:30',
          title = 'EDEGEM/VOORWAARTS A - KCBJ A', score = '15-16' } = opts;
  return `
    <a href="/v2/ranking/widget/game?id=${id}" class="game tw-text-default btn-feedback" data-id="${id}">
      <div class="col-12 event-box">
        <div class="d-flex align-items-center">
          <div>
            <div class="game-date d-flex flex-column align-items-center mr-3">
              <div class="date">${date}</div>
              <div class="time">${time}</div>
            </div>
          </div>
          <div class="flex-grow-1 title-wrapper d-flex flex-column">
            <div>${title}</div>
            <small>HOOFDKLASSE 1 A - VELD SENIOREN</small>
          </div>
          <div class="score-wrapper">
            <div class="score-details">
              ${score === null ? '' : `<span class="score">${score}</span>`}
            </div>
          </div>
        </div>
      </div>
    </a>`;
}

const series: SeriesConfig = {
  seriesId: '213415',
  seriesLabel: 'Hoofdklasse 1A',
  ourTeamMarker: 'EDEGEM',
  teamId: 'EDEGEM A',
  teamLabel: 'Edegem A',
  displayName: 'Edegem A'
};

const options = { seasonStartYear: 2026, boundaryMonth: 8, durationMinutes: 90 };

describe('parseSeriesFragment', () => {
  it('leest de velden van een wedstrijdblok', () => {
    const [raw] = parseSeriesFragment(gameBlock());
    expect(raw.gameId).toBe('41664694');
    expect(raw.dayMonth).toBe('27/09');
    expect(raw.time).toBe('15:30');
    expect(raw.title).toBe('EDEGEM/VOORWAARTS A - KCBJ A');
  });

  it('neemt de reeksnaam uit de <small> niet mee in de titel', () => {
    const [raw] = parseSeriesFragment(gameBlock());
    expect(raw.title).not.toContain('VELD SENIOREN');
  });

  it('leest meerdere blokken', () => {
    const html = gameBlock({ id: '1' }) + gameBlock({ id: '2' });
    expect(parseSeriesFragment(html).map(r => r.gameId)).toEqual(['1', '2']);
  });

  it('geeft een lege lijst bij onzin in plaats van te werpen', () => {
    expect(parseSeriesFragment('<p>geen wedstrijden</p>')).toEqual([]);
    expect(parseSeriesFragment('')).toEqual([]);
  });
});

describe('seizoensjaar', () => {
  it('rekent september tot het seizoen dat dit jaar begon', () => {
    expect(seasonStartYearFor(new Date(2026, 8, 15), 8)).toBe(2026);
  });

  it('rekent maart tot het seizoen dat vorig jaar begon', () => {
    expect(seasonStartYearFor(new Date(2027, 2, 14), 8)).toBe(2026);
  });

  it('geeft najaarsmaanden het startjaar en voorjaarsmaanden het jaar erna', () => {
    expect(resolveYear(9, 2026, 8)).toBe(2026);
    expect(resolveYear(3, 2026, 8)).toBe(2027);
  });
});

describe('toStartDate', () => {
  it('maakt een datum in clubtijd', () => {
    const date = toStartDate('27/09', '15:30', 2026, 8)!;
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(8);
    expect(date.getDate()).toBe(27);
    expect(date.getHours()).toBe(15);
    expect(date.getMinutes()).toBe(30);
  });

  it('zet een voorjaarswedstrijd in het volgende kalenderjaar', () => {
    expect(toStartDate('14/03', '11:00', 2026, 8)!.getFullYear()).toBe(2027);
  });

  it('valt terug op middernacht als de tijd ontbreekt', () => {
    expect(toStartDate('27/09', null, 2026, 8)!.getHours()).toBe(0);
  });

  it('weigert een datum die niet bestaat', () => {
    // JS rolt 31/02 stil door naar maart; dat mag hier niet gebeuren.
    expect(toStartDate('31/02', '15:30', 2026, 8)).toBeNull();
  });

  it('weigert onleesbare invoer', () => {
    expect(toStartDate(null, '15:30', 2026, 8)).toBeNull();
    expect(toStartDate('zomaar', '15:30', 2026, 8)).toBeNull();
    expect(toStartDate('27/13', '15:30', 2026, 8)).toBeNull();
  });
});

describe('toGame', () => {
  it('herkent een thuiswedstrijd aan de kant waar onze ploeg staat', () => {
    const [raw] = parseSeriesFragment(gameBlock());
    const game = toGame(raw, series, options)!;
    expect(game.isHomeGame).toBe(true);
    expect(game.teamId).toBe('EDEGEM A');
    expect(game.teamLabel).toBe('Edegem A');
  });

  it('herkent een uitwedstrijd', () => {
    const [raw] = parseSeriesFragment(
      gameBlock({ title: 'RIJKO 1 A - EDEGEM/VOORWAARTS A' })
    );
    expect(toGame(raw, series, options)!.isHomeGame).toBe(false);
  });

  it('kort de ploegnaam in voor de weergave en bewaart de ruwe titel', () => {
    const [raw] = parseSeriesFragment(gameBlock());
    const game = toGame(raw, series, options)!;
    expect(game.title).toBe('Edegem A - KCBJ A');
    expect(game.rawTitle).toBe('EDEGEM/VOORWAARTS A - KCBJ A');
  });

  it('schat een eindtijd, want de reeks-pagina geeft die niet', () => {
    const [raw] = parseSeriesFragment(gameBlock());
    const game = toGame(raw, series, options)!;
    expect(game.end.getTime() - game.start.getTime()).toBe(90 * 60_000);
  });

  it('laat wedstrijden van andere ploegen in de reeks liggen', () => {
    const [raw] = parseSeriesFragment(
      gameBlock({ title: 'CATBA A - NEERLANDIA 1 A' })
    );
    expect(toGame(raw, series, options)).toBeNull();
  });

  it('gebruikt het Twizzit-event-id als sleutel', () => {
    const [raw] = parseSeriesFragment(gameBlock({ id: '41665412' }));
    expect(toGame(raw, series, options)!.id).toBe('41665412');
  });
});

describe('parseSeriesGames', () => {
  it('houdt uit een volledig fragment alleen onze wedstrijden over', () => {
    const html =
      gameBlock({ id: '1', title: 'CATBA A - NEERLANDIA 1 A' }) +
      gameBlock({ id: '2', title: 'EDEGEM/VOORWAARTS A - KCBJ A' }) +
      gameBlock({ id: '3', title: 'ASKC A - EDEGEM/VOORWAARTS A' });

    const games = parseSeriesGames(html, series, options);
    expect(games.map(g => g.id)).toEqual(['2', '3']);
    expect(games.every(g => g.teamId === 'EDEGEM A')).toBe(true);
  });

  it('slaat blokken met een kapotte datum over', () => {
    const html = gameBlock({ id: '1', date: 'zomaar' }) + gameBlock({ id: '2' });
    expect(parseSeriesGames(html, series, options).map(g => g.id)).toEqual(['2']);
  });
});
