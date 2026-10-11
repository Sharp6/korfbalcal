import { InjectionToken } from '@angular/core';

/**
 * Alles wat clubspecifiek is, op één plek. De ploegenlijst staat hier NIET in:
 * die wordt uit de kalenderdata afgeleid (zie `game-mapping.ts`).
 */
export interface ClubConfig {
  /**
   * Hoe de club in wedstrijdtitels voorkomt. De API is hierin niet consistent
   * ('VOORWAARTS A', maar ook 'VOORW'), dus meerdere varianten zijn normaal.
   * Volgorde maakt niet uit: er wordt altijd op de langste eerst gematcht.
   */
  readonly titleAliases: readonly string[];

  /** Waarnaar de aliassen in de weergegeven titel worden ingekort. */
  readonly displayName: string;

  /** Twizzit-widget waaruit de kalender komt. */
  readonly widgetSettingsId: string;

  /**
   * Clublogo voor de story. Bewust een relatief pad naar een eigen asset, niet
   * een URL elders: de export tekent de preview op een canvas, en een afbeelding
   * van een andere origin zonder passende CORS-header maakt dat canvas onbruikbaar
   * ("tainted"). Relatief, zodat `<base href>` blijft werken op GitHub Pages.
   */
  readonly logoUrl: string;
}

export const CLUB_CONFIG = new InjectionToken<ClubConfig>('CLUB_CONFIG');

export const VOORWAARTS_CONFIG: ClubConfig = {
  titleAliases: ['VOORWAARTS', 'VOORW', 'VW'],
  displayName: 'VW',
  widgetSettingsId: '40233',
  logoUrl: 'voorwaarts.png'
};
