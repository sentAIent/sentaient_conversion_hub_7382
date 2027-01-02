import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { DEFENSIVE_SYSTEM_PROFILES } from '@/lib/quant/adminComparisonLedgerEngine';
import {
  getAdminAnalysisLedgerState,
  getAllAutonomousWeekSlates,
  getDiscrepancyReports,
  getWeek15MultiModelState,
  getWeeklyAutopilotStatus,
  getWeeklyDiagnosticReports,
} from '@/lib/quant/quantLedgerStore';
import { AdminAnalysisLedgerConsole } from '@/components/admin/AdminAnalysisLedgerConsole';

export const dynamic = 'force-dynamic';

export default async function AdminAnalysisLedgerPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  let isAdmin = Boolean(user.email && adminEmails.includes(user.email.toLowerCase()));

  if (!isAdmin) {
    const serviceSupabase = getServiceSupabase();
    if (serviceSupabase) {
      const { data: profile } = await serviceSupabase
        .from('users')
        .select('is_admin, subscription_tier')
        .eq('id', user.id)
        .single();
      if (profile && (profile.is_admin === true || profile.subscription_tier === 'admin')) {
        isAdmin = true;
      }
    }
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0c0f] p-4">
        <div className="max-w-md rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center text-red-400">
          <ShieldAlert size={48} className="mx-auto mb-4" />
          <h1 className="mb-2 text-2xl font-black">Access Denied</h1>
          <p className="text-sm">
            Admin privileges are required to view the V1 vs. V2 Reanalysis &amp; Running Takeaways Ledger.
          </p>
          <Link href="/" className="mt-6 inline-block text-indigo-400 hover:text-indigo-300">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const state = getAdminAnalysisLedgerState();
  const defensiveSystems = Object.values(DEFENSIVE_SYSTEM_PROFILES).sort(
    (a, b) => a.nflRank - b.nflRank
  );
  const discrepancyReports = getDiscrepancyReports({ isAdmin: true });
  const week15State = getWeek15MultiModelState();
  const autopilotStatus = getWeeklyAutopilotStatus();
  const weeklyDiagnostics = getWeeklyDiagnosticReports();
  const autonomousSlates = getAllAutonomousWeekSlates();

  return (
    <AdminAnalysisLedgerConsole
      initialState={state}
      defensiveSystems={defensiveSystems}
      initialDiscrepancyReports={discrepancyReports}
      initialWeek15State={week15State}
      initialAutopilotStatus={autopilotStatus}
      initialWeeklyDiagnostics={weeklyDiagnostics}
      initialAutonomousSlates={autonomousSlates}
    />
  );
}
