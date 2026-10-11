// Relatief: nginx in de container proxyt beide naar Twizzit (zie nginx.conf), net
// zoals de dev-proxy dat lokaal doet. Geen CORS nodig, geen Worker ertussen.
export const environment = {
  production: true,
  /** Twizzit-kalenderwidget; via nginx naar static.twizzit.com/v2. */
  apiBaseUrl: '/api',
  /** Twizzit-rankingwidget; via nginx naar app.twizzit.com/v2. */
  seriesApiBaseUrl: '/series-api'
};
