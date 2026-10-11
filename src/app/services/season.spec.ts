import { resolveYearInSeason, seasonFor, seasonStartYearFor, SEASON_BOUNDARY_MONTH } from './season';

describe('seasonStartYearFor', () => {
  it('rekent de najaarshelft tot het seizoen dat dit jaar begon', () => {
    expect(seasonStartYearFor(new Date(2026, 7, 1))).toBe(2026);   // 1 augustus
    expect(seasonStartYearFor(new Date(2026, 9, 3))).toBe(2026);   // oktober
    expect(seasonStartYearFor(new Date(2026, 11, 31))).toBe(2026); // 31 december
  });

  it('rekent de voorjaarshelft tot het seizoen dat vorig jaar begon', () => {
    expect(seasonStartYearFor(new Date(2027, 0, 1))).toBe(2026);   // 1 januari
    expect(seasonStartYearFor(new Date(2027, 2, 14))).toBe(2026);  // maart
    expect(seasonStartYearFor(new Date(2027, 6, 31))).toBe(2026);  // 31 juli
  });

  it('schakelt om op de grensmaand', () => {
    expect(seasonStartYearFor(new Date(2027, 6, 31))).toBe(2026);  // juli: nog oud
    expect(seasonStartYearFor(new Date(2027, 7, 1))).toBe(2027);   // augustus: nieuw
  });
});

describe('seasonFor', () => {
  const season = seasonFor(new Date(2026, 9, 3));

  it('loopt van 1 augustus tot en met 31 juli', () => {
    expect(season.start.getFullYear()).toBe(2026);
    expect(season.start.getMonth()).toBe(7);
    expect(season.start.getDate()).toBe(1);

    expect(season.end.getFullYear()).toBe(2027);
    expect(season.end.getMonth()).toBe(6);
    expect(season.end.getDate()).toBe(31);
  });

  it('bevat de voorjaarshelft, die bij een kalenderjaar zou wegvallen', () => {
    const maart = new Date(2027, 2, 14);
    expect(maart >= season.start && maart <= season.end).toBe(true);
  });

  it('heeft een leesbaar label', () => {
    expect(season.label).toBe('2026-2027');
  });

  it('sluit naadloos aan op het volgende seizoen', () => {
    const volgend = seasonFor(new Date(2027, 8, 1));
    expect(volgend.start.getTime() - season.end.getTime()).toBe(1000);
  });
});

describe('resolveYearInSeason', () => {
  it('geeft najaarsmaanden het startjaar en voorjaarsmaanden het jaar erna', () => {
    expect(resolveYearInSeason(9, 2026)).toBe(2026);
    expect(resolveYearInSeason(3, 2026)).toBe(2027);
  });

  it('gebruikt dezelfde grens als de rest', () => {
    expect(resolveYearInSeason(SEASON_BOUNDARY_MONTH, 2026)).toBe(2026);
    expect(resolveYearInSeason(SEASON_BOUNDARY_MONTH - 1, 2026)).toBe(2027);
  });
});
