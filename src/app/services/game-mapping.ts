import { ClubConfig } from '../models/club-config';
import { CalendarEventDto, Game, OTHER_TEAM_ID, TeamOption } from '../models/game.model';

/**
 * Pure functies die een Twizzit-kalenderevent omzetten naar een `Game`, en de
 * ploegenlijst uit die wedstrijden afleiden. Geen Angular, geen state, geen
 * mutatie van de invoer -- zodat dit testbaar is en veilig meerdere keren mag
 * draaien (een RxJS-operator kan per abonnee opnieuw uitgevoerd worden).
 */

/** Twizzit gebruikt eventType 3 voor wedstrijden; 1 en 2 zijn o.a. trainingen. */
export const MATCH_EVENT_TYPE = 3;

/** 'THUIS - UIT'. De koppeltekens staan altijd met spaties eromheen. */
const SIDE_SEPARATOR = /\s+-\s+/;

/** Een leeftijdscategorie ergens in de ploegnaam: 'VOORWAARTS U17 A' -> 17. */
const AGE_PATTERN = /\bU\s*(\d{1,2})\b/i;

/** Een kant die enkel uit een leeftijdscategorie bestaat: 'U13'. */
const BARE_YOUTH_PATTERN = /^U\s*\d{1,2}$/i;

/** De ploegaanduiding van de kern: de losse letter in 'VOORWAARTS A'. */
const KERN_PATTERN = /\b([A-Z])\b/;

const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Bouwt het patroon waarmee de clubnaam in een titel wordt herkend.
 *
 * Twee details die ertoe doen:
 * - Langste alias eerst, anders eet 'VOORW' de eerste helft van 'VOORWAARTS'
 *   op en blijft er 'AARTS' staan.
 * - `\b` eromheen, anders matcht de korte alias 'VW' binnen de tegenstander
 *   'KVW' en denkt de app dat dat onze ploeg is.
 */
export function buildAliasPattern(aliases: readonly string[]): RegExp {
  const sorted = [...aliases]
    .filter(alias => alias.length > 0)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);

  if (sorted.length === 0) {
    // Matcht nooit; elke wedstrijd komt dan in de Overig-bucket.
    return /(?!)/;
  }
  return new RegExp(`\\b(?:${sorted.join('|')})\\b`, 'i');
}

/**
 * De API levert 'YYYY-MM-DD HH:mm[:ss]' zonder tijdzone: dat is clubtijd.
 * Expliciet ontleden i.p.v. `new Date(string)`, want dat formaat valt buiten
 * ISO-8601 en is dan implementatie-afhankelijk.
 */
export function parseLocalDateTime(value: string): Date | null {
  const match = DATE_TIME_PATTERN.exec(value?.trim() ?? '');
  if (!match) {
    return null;
  }
  const [, year, month, day, hours, minutes, seconds] = match;
  const date = new Date(+year, +month - 1, +day, +hours, +minutes, seconds ? +seconds : 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Splitst 'VW A - KWIK A' in de thuis- en uitploeg. */
export function splitSides(title: string): string[] {
  return title.split(SIDE_SEPARATOR).map(side => side.trim()).filter(side => side.length > 0);
}

/**
 * Welke kant van de titel is onze ploeg? -1 als we het niet kunnen bepalen.
 *
 * Eerst op clubnaam, want die is het betrouwbaarst. Lukt dat niet, dan vallen we
 * terug op een kant die enkel een leeftijdscategorie is ('Sikopi U13 - U13'):
 * bij zo'n invoer is de kant zonder clubnaam de onze.
 */
export function findOurSideIndex(sides: readonly string[], aliasPattern: RegExp): number {
  const byAlias = sides.findIndex(side => aliasPattern.test(side));
  if (byAlias !== -1) {
    return byAlias;
  }
  return sides.findIndex(side => BARE_YOUTH_PATTERN.test(side));
}

/**
 * Leidt de ploeg-id af uit onze kant van de titel, op leeftijds-/kernniveau:
 * 'VOORWAARTS U17 A' en 'VOORWAARTS U17 B' vallen samen onder 'U17'.
 *
 * Dat is bewust grofkorrelig. De data bevat zowel 'VOORWAARTS U13 A' als het
 * slordig ingevoerde 'U13', en die horen in hetzelfde vakje thuis -- anders
 * krijg je drie checkboxen voor één leeftijdsgroep. Wil je per ploeg filteren,
 * dan is dit de enige functie die moet veranderen.
 */
export function deriveTeamId(ourSide: string, aliasPattern: RegExp): string | null {
  const age = AGE_PATTERN.exec(ourSide);
  if (age) {
    return `U${Number(age[1])}`;
  }
  const withoutClub = stripAll(ourSide, aliasPattern, '').trim();
  const kern = KERN_PATTERN.exec(withoutClub);
  return kern ? kern[1].toUpperCase() : null;
}

/** Kort de clubnaam in: 'VOORWAARTS U17 A - RIJKO U17 B' -> 'VW U17 A - RIJKO U17 B'. */
export function normalizeTitle(title: string, aliasPattern: RegExp, displayName: string): string {
  return stripAll(title, aliasPattern, displayName);
}

/**
 * Vervangt ALLE voorkomens. `aliasPattern` is bewust niet-globaal (zodat
 * `.test()` geen `lastIndex`-state meesleept), dus hier wordt de globale variant
 * gemaakt -- gecachet, want dit draait per wedstrijd.
 */
function stripAll(value: string, aliasPattern: RegExp, replacement: string): string {
  return value.replace(globalVariantOf(aliasPattern), replacement);
}

const globalPatternCache = new Map<string, RegExp>();

function globalVariantOf(pattern: RegExp): RegExp {
  const cached = globalPatternCache.get(pattern.source);
  if (cached) {
    cached.lastIndex = 0;
    return cached;
  }
  const global = new RegExp(pattern.source, 'gi');
  globalPatternCache.set(pattern.source, global);
  return global;
}

export function teamLabelFor(teamId: string, displayName: string): string {
  if (teamId === OTHER_TEAM_ID) {
    return 'Overig';
  }
  // Jeugd spreekt voor zich ('U13'); de kern niet, die krijgt de clubnaam ervoor.
  return /^U\d+$/.test(teamId) ? teamId : `${displayName} ${teamId}`;
}

/** `null` als het event geen bruikbare wedstrijd is (verkeerd type of kapotte datum). */
export function mapEventToGame(event: CalendarEventDto, config: ClubConfig): Game | null {
  if (event?.eventType !== MATCH_EVENT_TYPE) {
    return null;
  }
  return mapWithPattern(event, config, buildAliasPattern(config.titleAliases));
}

/** Zelfde als `mapEventToGame`, maar met een al gebouwd aliaspatroon. */
function mapWithPattern(event: CalendarEventDto, config: ClubConfig, aliasPattern: RegExp): Game | null {
  const start = parseLocalDateTime(event.start);
  const end = parseLocalDateTime(event.end);
  if (!start || !end) {
    return null;
  }

  const rawTitle = event.title ?? '';
  const sides = splitSides(rawTitle);
  const ourSideIndex = findOurSideIndex(sides, aliasPattern);
  const derivedTeamId = ourSideIndex === -1 ? null : deriveTeamId(sides[ourSideIndex], aliasPattern);
  const teamId = derivedTeamId ?? OTHER_TEAM_ID;

  return {
    id: String(event.eventId ?? event.id),
    title: normalizeTitle(rawTitle, aliasPattern, config.displayName),
    rawTitle,
    start,
    end,
    teamId,
    teamLabel: teamLabelFor(teamId, config.displayName),
    // Thuis = onze ploeg staat links. Betrouwbaarder dan kijken of de titel met
    // de clubnaam begint: dat markeerde 'U13 - Vobako U13A' onterecht als uit.
    isHomeGame: derivedTeamId !== null && ourSideIndex === 0
  };
}

export function mapEventsToGames(events: readonly CalendarEventDto[], config: ClubConfig): Game[] {
  if (!Array.isArray(events)) {
    return [];
  }
  const aliasPattern = buildAliasPattern(config.titleAliases);
  return events
    .map(event => (event?.eventType === MATCH_EVENT_TYPE ? mapWithPattern(event, config, aliasPattern) : null))
    .filter((game): game is Game => game !== null)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * De ploegenlijst voor de filters, afgeleid uit de wedstrijden zelf. Een nieuwe
 * ploeg (een C-kern, een U21) verschijnt dus automatisch, zonder codewijziging.
 * Sortering: kern alfabetisch, dan jeugd op leeftijd, Overig altijd laatst.
 */
export function deriveTeamOptions(games: readonly Game[]): TeamOption[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const game of games) {
    const existing = counts.get(game.teamId);
    if (existing) {
      existing.count++;
    } else {
      counts.set(game.teamId, { label: game.teamLabel, count: 1 });
    }
  }

  return [...counts.entries()]
    .map(([id, { label, count }]) => ({ id, label, count }))
    .sort((a, b) => teamSortKey(a.id) - teamSortKey(b.id) || a.label.localeCompare(b.label, 'nl'));
}

/**
 * Volgorde in de filterlijst: eerst de kern (een losse letter of cijfer), dan
 * de jeugd op leeftijd, dan ploegen uit een extra bron, en Overig altijd laatst.
 */
function teamSortKey(teamId: string): number {
  if (teamId === OTHER_TEAM_ID) {
    return 3000;
  }
  if (/^[A-Z0-9]$/.test(teamId)) {
    return 0;
  }
  const age = /^U(\d+)$/.exec(teamId);
  return age ? 1000 + Number(age[1]) : 2000;
}
