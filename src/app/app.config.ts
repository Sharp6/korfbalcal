import { ApplicationConfig, provideZoneChangeDetection, LOCALE_ID, inject } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient } from '@angular/common/http';
import { CLUB_CONFIG, VOORWAARTS_CONFIG } from './models/club-config';
import { EDEGEM_SERIES_CONFIG, SERIES_SOURCE_CONFIG } from './models/series-source.config';
import { GAME_SOURCES } from './services/games.service';
import { CalendarWidgetSource } from './services/sources/calendar-widget.source';
import { SeriesWidgetSource } from './services/sources/series-widget.source';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
    { provide: LOCALE_ID, useValue: 'nl-BE' },
    { provide: CLUB_CONFIG, useValue: VOORWAARTS_CONFIG },
    { provide: SERIES_SOURCE_CONFIG, useValue: EDEGEM_SERIES_CONFIG },
    {
      // De enige plek waar staat uit welke bronnen de wedstrijden komen.
      // SeriesWidgetSource hier weghalen is genoeg om de Edegem-omweg te stoppen.
      provide: GAME_SOURCES,
      useFactory: () => [inject(CalendarWidgetSource), inject(SeriesWidgetSource)]
    }
  ]
};
