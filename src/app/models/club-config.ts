import { InjectionToken } from '@angular/core';

/**
 * Alles wat clubspecifiek is, op één plek. De ploegen staan hier NIET in: dat
 * zijn de ploegen die in de registry als "ours" aangevinkt staan.
 */
export interface ClubConfig {
  /**
   * Naam van de eigen club in de registry. Haar ploegen komen eerst in de
   * filters; ploegen van een andere club die we ook volgen komen erna.
   */
  readonly organisationName: string;

  /**
   * Clublogo voor de story. Bewust een relatief pad naar een eigen asset, niet
   * een URL elders: de export tekent de preview op een canvas, en een afbeelding
   * van een andere origin zonder passende CORS-header maakt dat canvas onbruikbaar
   * ("tainted").
   */
  readonly logoUrl: string;
}

export const CLUB_CONFIG = new InjectionToken<ClubConfig>('CLUB_CONFIG');

export const VOORWAARTS_CONFIG: ClubConfig = {
  organisationName: 'Voorwaarts',
  logoUrl: 'voorwaarts.png'
};
