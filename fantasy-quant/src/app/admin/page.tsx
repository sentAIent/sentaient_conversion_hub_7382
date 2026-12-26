import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Settings, Users, ShieldAlert, Cpu, Share2, Activity, Brain, GitCompare } from 'lucide-react'

export default async function AdminDashboard() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check if user is an admin via environment variable
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase());
  const isEnvAdmin = user.email && adminEmails.includes(user.email.toLowerCase());

  if (!isEnvAdmin) {
    return (
      <div className="min-h-screen bg-[#0a0c0f] flex items-center justify-center p-4">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-8 rounded-2xl max-w-md text-center">
          <ShieldAlert size={48} className="mx-auto mb-4" />
          <h1 className="text-2xl font-black mb-2">Access Denied</h1>
          <p className="text-sm">You do not have administrative privileges. Please ensure your email is added to the ADMIN_EMAILS environment variable.</p>
          <Link href="/" className="mt-6 inline-block text-indigo-400 hover:text-indigo-300">Return to Dashboard</Link>
        </div>
      </div>
    )
  }

  // Fetch some basic stats for the dashboard
  const { count: usersCount } = await supabase.from('user_settings').select('*', { count: 'exact', head: true })
  const { count: sharedLineupsCount } = await supabase.from('shared_lineups').select('*', { count: 'exact', head: true })
  
  // Calculate active DFS users
  // We'll approximate this by checking users with a non-null dfs_preferences (or just use total users for now if the field doesn't exist)
  // Let's check how many users have max_exposure set, which indicates they've used DFS tools
  const { count: dfsUsersCount } = await supabase.from('user_settings').select('*', { count: 'exact', head: true }).not('mme_config', 'is', null)

  return (
    <div className="min-h-screen bg-[#0a0c0f] text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-3">
              <ShieldAlert className="text-indigo-500" />
              Admin Command Center
            </h1>
            <p className="text-gray-400 mt-1">Manage users, override projections, and view system health.</p>
          </div>
          <Link href="/" className="px-4 py-2 bg-white/[0.05] hover:bg-white/[0.1] rounded-lg transition-colors">
            Exit Admin
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-6">
            <div className="flex items-center gap-3 text-gray-400 mb-2">
              <Users size={20} />
              <h3 className="font-semibold">Total Registered Users</h3>
            </div>
            <div className="text-4xl font-black">{usersCount || 0}</div>
          </div>
          
          <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-6">
            <div className="flex items-center gap-3 text-gray-400 mb-2">
              <Share2 size={20} />
              <h3 className="font-semibold">Total Shared Lineups</h3>
            </div>
            <div className="text-4xl font-black text-emerald-400">{sharedLineupsCount || 0}</div>
            <div className="text-xs text-gray-500 mt-1">Viral hooks created</div>
          </div>
          
          <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-6">
            <div className="flex items-center gap-3 text-gray-400 mb-2">
              <Activity size={20} />
              <h3 className="font-semibold">Active DFS Users</h3>
            </div>
            <div className="text-4xl font-black text-indigo-400">{dfsUsersCount || 0}</div>
            <div className="text-xs text-gray-500 mt-1">Saved MME configurations</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-8 text-center">
            <Brain className="mx-auto mb-3 h-8 w-8 text-indigo-400" />
            <h2 className="text-xl font-bold mb-3">Nth-Degree Prediction Autopsy Console</h2>
            <p className="text-gray-400 mb-6 text-sm">
              Inspect 12-factor SHAP attributions, chain-of-thought math, Champion vs Shadow divergence, and counterfactual stress tests across all Week 14 bets &amp; fantasy projections.
            </p>
            <Link
              href="/admin/predictions"
              className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all"
            >
              Open Glass-Box Inspector
            </Link>
          </div>

          <div className="bg-white/[0.02] border border-rose-500/20 rounded-2xl p-8 text-center">
            <GitCompare className="mx-auto mb-3 h-8 w-8 text-rose-400" />
            <h2 className="text-xl font-bold mb-3">Week 15 V1/V2/V3 &amp; Takeaways Ledger</h2>
            <p className="text-gray-400 mb-6 text-sm">
              Supreme Admin console for parallel Week 15 V1/V2/V3 grading, 8 V3 structural fixes, Week 14 Final 15/15 V1 vs V2 comparison, DC scheme matrix, and running takeaways ledger.
            </p>
            <Link
              href="/admin/analysis-ledger"
              className="inline-block px-6 py-3 bg-rose-600 hover:bg-rose-500 rounded-xl font-bold transition-all"
            >
              Open Week 15 &amp; Takeaways Console
            </Link>
          </div>

          <div className="bg-white/[0.02] border border-white/[0.05] rounded-2xl p-8 text-center">
            <h2 className="text-xl font-bold mb-4">Quant Prediction Ledger</h2>
            <p className="text-gray-400 mb-6 max-w-lg mx-auto text-sm">
              Inspect the live Week 15 slate, Week 14 ledger, 5-pass pre-game audit, walk-forward calibration, and governance controls in Supreme Admin mode.
            </p>
            <Link
              href="/quant-ledger"
              className="inline-block px-6 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-bold transition-all"
            >
              Open Quant Prediction Ledger
            </Link>
          </div>
        </div>

        {/* Complete Sub-Console Matrix */}
        <div className="mt-8 bg-white/[0.02] border border-white/[0.06] rounded-2xl p-6">
          <h2 className="text-lg font-bold mb-4">All Supreme Admin Sub-Consoles &amp; Ops Tools</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <Link
              href="/admin/reconciliation"
              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 transition-colors"
            >
              <div className="font-bold text-white">Tuesday Reconciliation Audit</div>
              <div className="text-xs text-gray-400 mt-1">Post-game MAE, RMSE, Brier score &amp; PSI drift audit</div>
            </Link>
            <Link
              href="/admin/gameday-simulator"
              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 transition-colors"
            >
              <div className="font-bold text-white">Game Day Live Simulator</div>
              <div className="text-xs text-gray-400 mt-1">Admin event dispatcher &amp; live QA control deck</div>
            </Link>
            <Link
              href="/admin/methodologies"
              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 transition-colors"
            >
              <div className="font-bold text-white">Admin Methodologies Console</div>
              <div className="text-xs text-gray-400 mt-1">Model weightings &amp; mathematical governance specs</div>
            </Link>
            <Link
              href="/admin/store-assets"
              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 transition-colors"
            >
              <div className="font-bold text-white">Store Assets Generator</div>
              <div className="text-xs text-gray-400 mt-1">App Store &amp; Google Play submission asset cards</div>
            </Link>
            <Link
              href="/explore"
              className="p-4 rounded-xl bg-slate-900/70 border border-cyan-500/30 hover:border-cyan-400 transition-colors"
            >
              <div className="font-bold text-cyan-300">All Views Directory →</div>
              <div className="text-xs text-gray-400 mt-1">Unified client + admin view launcher</div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
