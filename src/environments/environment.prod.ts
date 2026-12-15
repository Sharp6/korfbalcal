// Relatief: nginx in de container proxyt dit naar de korfbal-registry (zie
// nginx.conf), net zoals de dev-proxy dat lokaal doet. Geen CORS nodig.
export const environment = {
  production: true,
  apiBaseUrl: '/api'
};
