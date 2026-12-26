import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PUBLIC_NAVIGATION_ITEMS,
  DYNAMIC_QUICK_LINKS,
  getItemsByCategory,
  getFeaturedItemsByCategory,
  searchNavigationItems,
  getCategoryCounts,
} from '../src/lib/navigation/navigationCatalog.ts';

const ROOT_DIR = path.resolve(new URL('..', import.meta.url).pathname);
const APP_DIR = path.join(ROOT_DIR, 'src/app');

function collectPageRoutes(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectPageRoutes(full, acc);
    } else if (entry.name === 'page.tsx') {
      const rel = path.relative(APP_DIR, path.dirname(full));
      const normalized = rel ? `/${rel.replace(/\\/g, '/')}` : '/';
      acc.push(normalized);
    }
  }
  return acc.sort();
}

test('Global Shell Mounts CategorizedMegaNavbar Once With Zero Duplicate Navbar', () => {
  const layoutTxt = fs.readFileSync(path.join(APP_DIR, 'layout.tsx'), 'utf8');
  assert.ok(
    layoutTxt.includes('CategorizedMegaNavbar') && layoutTxt.includes('<CategorizedMegaNavbar />'),
    'src/app/layout.tsx must mount <CategorizedMegaNavbar /> globally'
  );

  const legacyNavbarTxt = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/GlobalNavbar.tsx'),
    'utf8'
  );
  assert.ok(
    legacyNavbarTxt.includes('return null') && !legacyNavbarTxt.includes('<CategorizedMegaNavbar'),
    'src/components/GlobalNavbar.tsx must return null to avoid duplicate navbars on pages that import it'
  );
});

test('100% Public Static Route Coverage & Zero Broken Hrefs in PUBLIC_NAVIGATION_ITEMS', () => {
  const allRoutes = collectPageRoutes(APP_DIR);
  const publicStaticRoutes = allRoutes.filter(
    (route) =>
      !route.startsWith('/admin') &&
      !route.includes('[') &&
      !route.startsWith('/fantasyquant')
  );

  const catalogHrefs = PUBLIC_NAVIGATION_ITEMS.map((item) => item.href);
  const uniqueHrefs = new Set(catalogHrefs);
  assert.equal(
    uniqueHrefs.size,
    catalogHrefs.length,
    'PUBLIC_NAVIGATION_ITEMS must not contain duplicate href entries'
  );

  const missingFromCatalog = publicStaticRoutes.filter((r) => !uniqueHrefs.has(r));
  assert.deepEqual(
    missingFromCatalog,
    [],
    `Every public static page must be indexed in PUBLIC_NAVIGATION_ITEMS; missing: ${missingFromCatalog.join(', ')}`
  );

  for (const href of catalogHrefs) {
    const pageFile = path.join(APP_DIR, href === '/' ? '' : href.slice(1), 'page.tsx');
    assert.ok(
      fs.existsSync(pageFile),
      `Catalog route "${href}" must map to an existing src/app page.tsx`
    );
  }

  for (const dyn of DYNAMIC_QUICK_LINKS) {
    assert.ok(
      dyn.href.startsWith('/players/') || dyn.href.startsWith('/strength-of-schedule/'),
      `Unexpected dynamic quick link route: ${dyn.href}`
    );
  }

  // Helper invariants
  const counts = getCategoryCounts(PUBLIC_NAVIGATION_ITEMS);
  const summed = Object.values(counts).reduce((a, b) => a + b, 0);
  assert.equal(summed, PUBLIC_NAVIGATION_ITEMS.length, 'Category counts must sum to catalog length');
  assert.ok(getItemsByCategory('scouting').length > 10, 'Scouting category populated');
  assert.ok(getFeaturedItemsByCategory('odds').length > 5, 'Odds featured items populated');
  const ybcResults = searchNavigationItems(PUBLIC_NAVIGATION_ITEMS, 'YBC', 'scouting');
  assert.ok(
    ybcResults.some((item) => item.href === '/football-analytics'),
    'Search helper must locate /football-analytics by metric keyword'
  );
});

test('Strict Supreme Admin Navigation Isolation Across Client & Public Surfaces', () => {
  const cleanFiles = [
    'src/lib/navigation/navigationCatalog.ts',
    'src/hooks/useAdminNavigation.ts',
    'src/components/navigation/CategorizedMegaNavbar.tsx',
    'src/components/navigation/CommandPalette.tsx',
    'src/components/navigation/ExploreDirectoryClient.tsx',
    'src/app/sitemap.ts',
  ];

  for (const rel of cleanFiles) {
    const txt = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.ok(
      !/["'`]\/admin(?:\/|["'`])/.test(txt),
      `${rel} must contain ZERO hardcoded /admin or /admin/* route strings`
    );
  }

  const sessionApiTxt = fs.readFileSync(
    path.join(APP_DIR, 'api/admin/session/route.ts'),
    'utf8'
  );
  assert.ok(
    sessionApiTxt.includes('isAdminRequest') && sessionApiTxt.includes('adminNavItems: []'),
    '/api/admin/session must verify isAdminRequest and return empty array to non-admins'
  );

  const adminRoutes = collectPageRoutes(APP_DIR).filter((r) => r.startsWith('/admin'));
  for (const route of adminRoutes) {
    assert.ok(
      sessionApiTxt.includes(`'${route}'`) || sessionApiTxt.includes(`"${route}"`),
      `/api/admin/session ADMIN_NAV_ITEMS must include admin console ${route}`
    );
  }

  const adminHubTxt = fs.readFileSync(path.join(APP_DIR, 'admin/page.tsx'), 'utf8');
  for (const subRoute of adminRoutes.filter((r) => r !== '/admin')) {
    assert.ok(
      adminHubTxt.includes(subRoute),
      `/admin hub must provide direct link to ${subRoute}`
    );
  }
});

test('Legacy /fantasyquant/* Routes Cleanly Redirect To Active Destinations', () => {
  const legacyRoutes = [
    'fantasyquant/landing/page.tsx',
    'fantasyquant/home/page.tsx',
    'fantasyquant/drafts/page.tsx',
    'fantasyquant/social/page.tsx',
    'fantasyquant/admin/page.tsx',
  ];

  for (const rel of legacyRoutes) {
    const txt = fs.readFileSync(path.join(APP_DIR, rel), 'utf8');
    assert.ok(
      txt.includes("from 'next/navigation'") && txt.includes('redirect('),
      `Legacy route src/app/${rel} must execute a Next.js redirect()`
    );
  }
});
