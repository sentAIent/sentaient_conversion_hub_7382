import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/security/adminAuth';

export interface AdminNavItemPayload {
  title: string;
  href: string;
  badge: string;
  description: string;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItemPayload[] = [
  {
    title: 'Admin Command Center',
    href: '/admin',
    badge: 'Core',
    description: 'System health, user tiers & Supreme Admin console hub',
  },
  {
    title: 'Week 15 V1/V2/V3 & Takeaways Ledger',
    href: '/admin/analysis-ledger',
    badge: 'Live',
    description: 'Parallel V1/V2/V3 grading, 8 V3 structural fixes & running takeaways',
  },
  {
    title: 'Nth-Degree Prediction Autopsy',
    href: '/admin/predictions',
    badge: 'SHAP',
    description: '12-factor attributions, chain-of-thought math & stress tests',
  },
  {
    title: 'Tuesday Reconciliation Audit',
    href: '/admin/reconciliation',
    badge: 'Audit',
    description: 'Post-game MAE, RMSE & PSI calibration drift verification',
  },
  {
    title: 'Game Day Live Simulator',
    href: '/admin/gameday-simulator',
    badge: 'QA',
    description: 'Admin event dispatcher & live gameday telemetry control deck',
  },
  {
    title: 'Admin Methodologies Console',
    href: '/admin/methodologies',
    badge: 'Spec',
    description: 'Statistical model weightings & governance methodologies',
  },
  {
    title: 'Store Assets Generator',
    href: '/admin/store-assets',
    badge: 'App',
    description: 'App Store & Google Play promotional screenshots & cards',
  },
] as const;

export async function GET(request: Request) {
  const isAdmin = await isAdminRequest(request);
  if (!isAdmin) {
    return NextResponse.json(
      { isAdmin: false, adminNavItems: [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  return NextResponse.json(
    { isAdmin: true, adminNavItems: ADMIN_NAV_ITEMS },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
