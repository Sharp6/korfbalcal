import { ClubConfig } from '../../models/club-config';
import { compareGames, Game, TeamKind } from '../../models/game.model';

/**
 * Van de API van de korfbal-registry naar `Game`. Puur en zonder Angular, zodat
 * het zonder HTTP getest kan worden.
 *
 * De types hieronder zijn enkel de velden die de app gebruikt; het volledige
 * schema staat in korfbal-registry/frontend/src/app/api/openapi.json.
 */

interface OrganisationDto {
  readonly name: string;
  readonly short_name: string | null;
}

/** Een ploeg in één seizoen (`GET /api/team-seasons`). */
export interface TeamSeasonDto {
  readonly id: string;
  readonly display_name: string;
  readonly team: {
    readonly id: string;
    readonly kind: 'club' | 'selection';
    readonly organisation: OrganisationDto;
  };
}

interface GameSideDto {
  /** Zoals de bond de ploeg noemt, of zoals ze ingevoerd is. */
  readonly name: string;
  readonly team_season: { readonly id: string } | null;
}

/** Een wedstrijd (`GET /api/games`). */
export interface GameDto {
  readonly id: string;
  /** 'YYYY-MM-DD'. */
  readonly day: string;
  /** 'HH:mm:ss' in clubtijd, of `null` zolang het uur niet vastligt. */
  readonly kickoff: string | null;
  readonly home: GameSideDto;
  readonly away: GameSideDto;
}

const YOUTH_PATTERN = /\bU\d{1,2}\b/i;

/** 'YYYY-MM-DD' voor de API, in lokale tijd: `toISOString()` zou naar UTC verschuiven. */
export function formatDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Lokale tijd; `new Date('2027-01-02')` zou middernacht UTC zijn. */
function toDate(day: string, time: string | null = null): Date {
  const [year, month, date] = day.split('-').map(Number);
  const [hours, minutes] = (time ?? '00:00').split(':').map(Number);
  return new Date(year, month - 1, date, hours, minutes);
}

/** 'Voorwaarts A' -> 'VW A'; 'U13 A' en 'Edegem A' blijven zo. */
export function teamLabel({ display_name, team: { organisation } }: TeamSeasonDto): string {
  const prefix = `${organisation.name} `;
  return organisation.short_name && display_name.startsWith(prefix)
    ? `${organisation.short_name} ${display_name.slice(prefix.length)}`
    : display_name;
}

/** Als `teamLabel`, maar met de club erbij: in een wedstrijdtitel zegt 'U13 A' te weinig. */
export function titleName(teamSeason: TeamSeasonDto): string {
  const label = teamLabel(teamSeason);
  const short = teamSeason.team.organisation.short_name;
  return !short || label.startsWith(`${short} `) ? label : `${short} ${label}`;
}

function teamKind({ display_name, team }: TeamSeasonDto, club: ClubConfig): TeamKind {
  if (team.organisation.name !== club.organisationName) {
    return 'extern';
  }
  return YOUTH_PATTERN.test(display_name) ? 'jeugd' : 'kern';
}

/**
 * De wedstrijden van de gevolgde clubploegen. De registry kent ook wedstrijden
 * waar geen van onze ploegen in speelt, en selecties (Antwerpen U13); die horen
 * niet in de clubkalender.
 *
 * Spelen twee van onze ploegen tegen elkaar, dan telt de wedstrijd voor de
 * thuisploeg.
 */
export function toGames(
  games: readonly GameDto[],
  followed: readonly TeamSeasonDto[],
  club: ClubConfig
): Game[] {
  const ours = new Map(
    followed.filter(({ team }) => team.kind === 'club').map(teamSeason => [teamSeason.id, teamSeason])
  );
  const oursOn = (side: GameSideDto) => side.team_season ? ours.get(side.team_season.id) : undefined;

  return games.flatMap((game): Game[] => {
    const home = oursOn(game.home);
    const away = oursOn(game.away);
    const our = home ?? away;
    if (!our) {
      return [];
    }
    return [{
      id: game.id,
      title: `${home ? titleName(home) : game.home.name} - ${away ? titleName(away) : game.away.name}`,
      day: toDate(game.day),
      start: game.kickoff ? toDate(game.day, game.kickoff) : null,
      teamId: our.team.id,
      teamLabel: teamLabel(our),
      teamKind: teamKind(our, club),
      isHomeGame: home !== undefined
    }];
  }).sort(compareGames);
}
