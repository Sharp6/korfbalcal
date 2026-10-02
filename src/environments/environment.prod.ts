export const environment = {
  production: true,
  apiBaseUrl: 'https://korfbalcal.vitalcloud.workers.dev/api',
  /**
   * app.twizzit.com stuurt GEEN CORS-headers (static.twizzit.com wel), dus deze
   * route moet via de Worker lopen. Voeg daar een /series-api-pad toe dat naar
   * https://app.twizzit.com/v2 proxyt; zolang dat er niet is, faalt enkel de
   * Edegem-bron en blijft de rest van de app werken.
   */
  seriesApiBaseUrl: 'https://korfbalcal.vitalcloud.workers.dev/series-api'
};
