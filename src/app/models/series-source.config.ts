import { InjectionToken } from '@angular/core';

/**
 * Configuratie van de reeks-bron: wedstrijden die NIET in de kalenderwidget van
 * de club zitten, maar wel in de competitiereeksen van de bond.
 *
 * Reden van bestaan: KC Edegem/Voorwaarts is in Twizzit een aparte club
 * (club_id 3461) naast Kon. K.C. Voorwaarts (club_id 109). De kalenderwidget
 * 40233 hoort bij club 109 en bevat die ploegen dus niet, en KC Edegem heeft
 * zelf nergens een kalenderwidget.
 *
 * DIT IS EEN TIJDELIJKE OMWEG. Zodra de Edegem-ploegen aan kalenderwidget 40233
 * worden toegevoegd, kan deze hele bron weg: zet `enabled` op false, of
 * verwijder `SeriesWidgetSource` uit de providers in `app.config.ts` en gooi
 * `src/app/services/sources/series-*` weg. De rest van de app merkt er niets van.
 */
export interface SeriesConfig {
  /** Reeks-id bij Twizzit. Let op: deze wisselt elk seizoen. */
  readonly seriesId: string;

  /** Alleen voor logging en foutmeldingen, bv. 'Hoofdklasse 1A'. */
  readonly seriesLabel: string;

  /**
   * Tekst waaraan onze kant van de titel herkend wordt, hoofdletterongevoelig.
   * Elke geconfigureerde reeks bevat precies één van onze ploegen, dus een
   * clubmarkering volstaat; de ploeg zelf komt uit `teamId` hieronder.
   */
  readonly ourTeamMarker: string;

  /** Ploeg-id in de filters. Bewust anders dan de kern 'A'/'B' van Voorwaarts. */
  readonly teamId: string;

  /** Wat de gebruiker in de filterlijst ziet. */
  readonly teamLabel: string;

  /** Waarmee de ploegnaam in de getoonde titel wordt vervangen. */
  readonly displayName: string;
}

export interface SeriesSourceConfig {
  /** Uit = de bron doet geen enkele aanvraag. */
  readonly enabled: boolean;

  /**
   * Maand waarin een nieuw seizoen begint. De reeks-pagina toont datums zonder
   * jaartal ('26/09'), dus het jaar wordt hieruit afgeleid.
   */
  readonly seasonBoundaryMonth: number;

  /** `null` = afleiden uit de datum van vandaag. */
  readonly seasonStartYear: number | null;

  /** De reeks-pagina geeft geen eindtijd; hiermee wordt er een geschat. */
  readonly defaultDurationMinutes: number;

  readonly series: readonly SeriesConfig[];
}

export const SERIES_SOURCE_CONFIG = new InjectionToken<SeriesSourceConfig>('SERIES_SOURCE_CONFIG');

/**
 * Geldig voor seizoen 2026-2027, nagekeken op 2026-10-02.
 * De reeks-id's wijzigen elk seizoen; ze zijn te vinden via de rankingwidget
 * van korfbal.be (app.twizzit.com/v2/ranking/widget?o=1126&lg=2&wsid=270265).
 */
export const EDEGEM_SERIES_CONFIG: SeriesSourceConfig = {
  enabled: true,
  seasonBoundaryMonth: 8,
  seasonStartYear: null,
  defaultDurationMinutes: 90,
  series: [
    {
      seriesId: '213415',
      seriesLabel: 'Hoofdklasse 1A',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM A',
      teamLabel: 'Edegem A',
      displayName: 'Edegem A'
    },
    {
      seriesId: '213445',
      seriesLabel: 'Hoofdklasse 1B',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM B',
      teamLabel: 'Edegem B',
      displayName: 'Edegem B'
    },
    {
      seriesId: '213470',
      seriesLabel: 'Gewestelijke 1C',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM 2',
      teamLabel: 'Edegem 2',
      displayName: 'Edegem 2'
    },
    {
      seriesId: '213400',
      seriesLabel: 'Beker van België',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM A',
      teamLabel: 'Edegem A',
      displayName: 'Edegem A'
    }
  ]
};
