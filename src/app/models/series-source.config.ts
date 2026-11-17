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

  /** De reeks-pagina geeft geen eindtijd; hiermee wordt er een geschat. */
  readonly defaultDurationMinutes: number;

  readonly series: readonly SeriesConfig[];
}

export const SERIES_SOURCE_CONFIG = new InjectionToken<SeriesSourceConfig>('SERIES_SOURCE_CONFIG');

/**
 * Geldig voor seizoen 2026-2027, veld nagekeken op 2026-10-02, zaal op 2026-11-17.
 * De reeks-id's wijzigen elk seizoen; ze zijn te vinden via de rankingwidgets
 * van korfbal.be. Veld en zaal zitten in een ANDERE widget, en zoeken in de
 * ene toont de reeksen van de andere niet:
 *   veld: app.twizzit.com/v2/ranking/widget?o=1126&lg=2&wsid=270265
 *   zaal: app.twizzit.com/v2/ranking/widget?o=1126&lg=2&wsid=44635
 *
 * Het veldseizoen loopt in het najaar en voorjaar, de zaal ertussen; beide
 * staan er altijd in, zodat het hele seizoen gedekt is. In de veldreeksen heet
 * de ploeg 'EDEGEM/VOORWAARTS A', in de zaalreeksen 'EDEGEM A'; de marker
 * 'EDEGEM' vangt beide.
 */
export const EDEGEM_SERIES_CONFIG: SeriesSourceConfig = {
  enabled: true,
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
    },
    {
      seriesId: '213675',
      seriesLabel: 'Hoofdklasse 1A zaal',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM A',
      teamLabel: 'Edegem A',
      displayName: 'Edegem A'
    },
    {
      seriesId: '213705',
      seriesLabel: 'Hoofdklasse 1B zaal',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM B',
      teamLabel: 'Edegem B',
      displayName: 'Edegem B'
    },
    {
      seriesId: '213735',
      seriesLabel: 'Gewestelijke 1B zaal',
      ourTeamMarker: 'EDEGEM',
      teamId: 'EDEGEM 2',
      teamLabel: 'Edegem 2',
      displayName: 'Edegem 2'
    }
  ]
};
