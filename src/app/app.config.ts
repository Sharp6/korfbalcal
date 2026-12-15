import { ApplicationConfig, provideZoneChangeDetection, LOCALE_ID, inject } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient } from '@angular/common/http';
import { CLUB_CONFIG, VOORWAARTS_CONFIG } from './models/club-config';
import { GAME_SOURCES } from './services/games.service';
import { RegistrySource } from './services/sources/registry.source';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
    { provide: LOCALE_ID, useValue: 'nl-BE' },
    { provide: CLUB_CONFIG, useValue: VOORWAARTS_CONFIG },
    {
      // De enige plek waar staat uit welke bronnen de wedstrijden komen.
      provide: GAME_SOURCES,
      useFactory: () => [inject(RegistrySource)]
    }
  ]
};
