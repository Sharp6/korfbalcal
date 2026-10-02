import { Game } from '../../models/game.model';
import { SeriesConfig } from '../../models/series-source.config';

/**
 * De reeks-pagina van de rankingwidget uitlezen.
 *
 * Twizzit levert hier HTML, geen JSON. Per wedstrijd één blok:
 *
 *   <a class="game" data-id="41664694">
 *     <div class="game-date"><div class="date">27/09</div><div class="time">15:30</div></div>
 *     <div class="title-wrapper"><div>CATBA A - NEERLANDIA 1 A</div><small>...</small></div>
 *     <div class="score-details"><span class="score">15-16</span></div>
 *   </a>
 *
 * Alles hier is puur en gebruikt alleen `DOMParser`, zodat het zonder HTTP
 * getest kan worden.
 */

const DAY_MONTH = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/;
const HOUR_MINUTE = /^\s*(\d{1,2})\s*:\s*(\d{2})\s*$/;
const SIDE_SEPARATOR = /\s+-\s+/;

export interface RawSeriesGame {
  readonly gameId: string | null;
  readonly dayMonth: string | null;
  readonly time: string | null;
  readonly title: string | null;
}

function text(node: Element | null): string | null {
  const value = node?.textContent?.trim().replace(/\s+/g, ' ');
  return value ? value : null;
}

/** Haalt de blokken uit het fragment zonder ze al te interpreteren. */
export function parseSeriesFragment(html: string): RawSeriesGame[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  return [...doc.querySelectorAll('a.game')].map(anchor => ({
    gameId: anchor.getAttribute('data-id'),
    dayMonth: text(anchor.querySelector('.game-date .date')),
    time: text(anchor.querySelector('.game-date .time')),
    // De titel is de eerste <div> zonder class binnen .title-wrapper; de <small>
    // eronder bevat de reeksnaam en moet er niet in meekomen.
    title: text(anchor.querySelector('.title-wrapper > div:not([class])'))
  }));
}

/**
 * Het seizoen waarin een datum valt. De reeks-pagina toont geen jaartal, dus
 * september hoort bij het startjaar en maart bij het jaar erna.
 */
export function seasonStartYearFor(today: Date, boundaryMonth: number): number {
  return today.getMonth() + 1 >= boundaryMonth ? today.getFullYear() : today.getFullYear() - 1;
}

export function resolveYear(month: number, seasonStartYear: number, boundaryMonth: number): number {
  return month >= boundaryMonth ? seasonStartYear : seasonStartYear + 1;
}

/** `null` als dag/maand of uur/minuut niet te lezen zijn. */
export function toStartDate(
  dayMonth: string | null,
  time: string | null,
  seasonStartYear: number,
  boundaryMonth: number
): Date | null {
  const date = DAY_MONTH.exec(dayMonth ?? '');
  if (!date) {
    return null;
  }
  const day = Number(date[1]);
  const month = Number(date[2]);
  if (day < 1 || day > 31 || month < 1 || month > 12) {
    return null;
  }

  const clock = HOUR_MINUTE.exec(time ?? '');
  const hours = clock ? Number(clock[1]) : 0;
  const minutes = clock ? Number(clock[2]) : 0;
  if (hours > 23 || minutes > 59) {
    return null;
  }

  const year = resolveYear(month, seasonStartYear, boundaryMonth);
  const result = new Date(year, month - 1, day, hours, minutes);
  // Vangt 31/02 op: JS rolt dat stil door naar maart.
  if (result.getDate() !== day || result.getMonth() !== month - 1) {
    return null;
  }
  return result;
}

/**
 * Zet één blok om naar een `Game`, of `null` als het niet onze wedstrijd is of
 * de datum onleesbaar is.
 *
 * Welke kant de onze is, wordt niet geraden: elke geconfigureerde reeks bevat
 * precies één van onze ploegen, en `teamId` komt uit die configuratie.
 */
export function toGame(
  raw: RawSeriesGame,
  series: SeriesConfig,
  options: { seasonStartYear: number; boundaryMonth: number; durationMinutes: number }
): Game | null {
  const rawTitle = raw.title ?? '';
  const sides = rawTitle.split(SIDE_SEPARATOR).map(side => side.trim()).filter(Boolean);
  if (sides.length < 2 || !raw.gameId) {
    return null;
  }

  const marker = series.ourTeamMarker.toUpperCase();
  const ourSideIndex = sides.findIndex(side => side.toUpperCase().includes(marker));
  if (ourSideIndex === -1) {
    return null;
  }

  const start = toStartDate(raw.dayMonth, raw.time, options.seasonStartYear, options.boundaryMonth);
  if (!start) {
    return null;
  }

  const title = sides
    .map((side, index) => (index === ourSideIndex ? series.displayName : side))
    .join(' - ');

  return {
    id: raw.gameId,
    title,
    rawTitle,
    start,
    end: new Date(start.getTime() + options.durationMinutes * 60_000),
    teamId: series.teamId,
    teamLabel: series.teamLabel,
    isHomeGame: ourSideIndex === 0
  };
}

export function parseSeriesGames(
  html: string,
  series: SeriesConfig,
  options: { seasonStartYear: number; boundaryMonth: number; durationMinutes: number }
): Game[] {
  return parseSeriesFragment(html)
    .map(raw => toGame(raw, series, options))
    .filter((game): game is Game => game !== null);
}
