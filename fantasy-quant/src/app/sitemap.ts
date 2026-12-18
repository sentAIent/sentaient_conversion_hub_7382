import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://fantasyquant.com';

  const routes = [
    '',
    '/dictionary',
    '/integrations',
    '/inactive-war-room',
    '/pickem-optimizer',
    '/live-odds-terminal',
    '/player-matchup-intel',
    '/quant-ledger',
    '/webgpu-sim',
    '/syndicate-portfolio',
    '/mlops',
    '/ngs-telemetry',
    '/copula-modeling',
    '/stadium-aerodynamics',
    '/dfs-mme-generator',
    '/contest-sim',
    '/ev-scanner',
    '/air-yards-regression',
    '/route-separation',
    '/cornerback-shadow',
    '/trench-warfare',
    '/funnel-defense',
    '/football-analytics',
    '/admin/reconciliation',
    '/admin/gameday-simulator',
    '/admin/store-assets',
    '/pricing',
    '/developer',
    '/audio-briefing',
    '/draft-copilot',
    '/dfs-autopsy',
    '/route-tree-canvas',
    '/alert-bots',
    '/ripple-simulator',
    '/tax-ledger',
    '/sharp-weather-radar',
    '/sgp-covariance',
    '/live-monte-carlo',
    '/account-deletion',
    '/privacy',
    '/terms',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/live-odds-terminal' ? 'hourly' : 'daily',
    priority: route === '' ? 1.0 : route.startsWith('/dictionary') || route.startsWith('/integrations') ? 0.9 : 0.8,
  }));
}
