import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CLUB_CONFIG, VOORWAARTS_CONFIG } from '../../models/club-config';
import { RegistrySource } from './registry.source';

describe('RegistrySource', () => {
  it('vraagt hele dagen op, ook als de einddatum om middernacht staat', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CLUB_CONFIG, useValue: VOORWAARTS_CONFIG }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const range = { start: new Date(2026, 11, 19, 15, 30), end: new Date(2026, 11, 20) };

    let received: unknown;
    TestBed.inject(RegistrySource).fetchGames(range).subscribe(games => (received = games));

    http.expectOne('/api/team-seasons?followed=true').flush([]);
    http.expectOne('/api/games?from_day=2026-12-19&to_day=2026-12-20').flush([]);
    expect(received).toEqual([]);
    http.verify();
  });
});
