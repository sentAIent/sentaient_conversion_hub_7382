import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { ROLE_STACKS, findEcosystemApp } from '../../services/ecosystemBridge';
import { usePassport } from '../../context/PassportContext';
import analytics from '../../services/ComprehensiveAnalytics';
import { fetchLiveCatalog, startStripeCheckout } from '../../services/checkoutClient';

export default function StackBuilder({ onCheckoutStack }) {
  const [selectedRole, setSelectedRole] = useState('real-estate');
  const [teamSize, setTeamSize] = useState('growth');
  const [priority, setPriority] = useState('automation');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [liveCatalog, setLiveCatalog] = useState({});
  const { passport } = usePassport();

  useEffect(() => {
    fetchLiveCatalog().then((cat) => setLiveCatalog(cat));
  }, []);

  const stack = ROLE_STACKS.find((s) => s.id === selectedRole) || ROLE_STACKS[0];
  const skuKey = `stack_${stack.id.replace(/-/g, '_')}`;
  const baseMonthly = liveCatalog[skuKey]?.price ?? stack.monthlyPrice;
  const multiplier = teamSize === 'solo' ? 0.7 : teamSize === 'enterprise' ? 1.6 : 1.0;
  const estMonthly = teamSize === 'growth' ? baseMonthly : Math.round((baseMonthly * multiplier) / 10) * 10;

  const handleProvision = async () => {
    setCheckoutError('');
    analytics.enrichFirmographics({
      roleInterest: selectedRole,
      teamScale: teamSize,
      selectedStack: stack.id,
    });
    analytics.trackIntent('stack_selected', { stackId: stack.id, teamSize, priority, estMonthly });
    analytics.trackIntent('checkout_initiated', { stackId: stack.id, estMonthly });

    if (onCheckoutStack) {
      onCheckoutStack(stack, estMonthly, teamSize);
      return;
    }

    setIsCheckingOut(true);
    try {
      await startStripeCheckout({
        productKey: skuKey,
        teamSize,
        customerEmail: passport?.user?.email || undefined,
        clientReferenceId: passport?.user?.email || undefined,
        successPath: '/checkout-success',
        cancelPath: '/pricing#stack-builder',
        metadata: {
          stackId: stack.id,
          stackName: stack.name,
          teamSize,
        },
      });
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to start Stripe Checkout.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <section
      id="stack-builder"
      className="w-full rounded-2xl bg-gradient-to-br from-[#0b1326] via-[#080e1c] to-[#050811] border border-sky-400/25 p-5 sm:p-8 text-white shadow-2xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-5 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-mono text-sky-300 mb-2">
            <Sparkles className="w-3.5 h-3.5" /> ROLE-BASED AI STACK BUILDER
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Build Your Connected sentAIent Stack
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Answer 3 quick questions to bundle our active platforms into one unified Passport & workflow.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 3-Question Configurator */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
              1. Primary Domain / Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ROLE_STACKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedRole(item.id);
                    setCheckoutError('');
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    selectedRole === item.id
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="text-xs font-bold">{item.name}</div>
                  <div className="text-[10px] font-mono text-sky-300 mt-0.5">{item.badge}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
                2. Team Scale
              </label>
              <div className="flex gap-2">
                {[
                  { id: 'solo', label: 'Solo' },
                  { id: 'growth', label: 'Team (2–25)' },
                  { id: 'enterprise', label: 'Enterprise' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTeamSize(opt.id)}
                    className={`flex-1 py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      teamSize === opt.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
                3. Primary Outcome
              </label>
              <div className="flex gap-2">
                {[
                  { id: 'automation', label: 'Automation' },
                  { id: 'alpha', label: 'Revenue/ROI' },
                  { id: 'compliance', label: 'Risk/Audit' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPriority(opt.id)}
                    className={`flex-1 py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      priority === opt.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Recommended Stack Summary & Checkout */}
        <div className="lg:col-span-5 rounded-2xl bg-black/45 border border-white/15 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-white/10 text-sky-300">
                {stack.badge}
              </span>
              <span className="text-xl font-extrabold text-white">
                ${estMonthly.toLocaleString()}<span className="text-xs font-normal text-slate-400">/mo</span>
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">{stack.name}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{stack.description}</p>

            <div className="space-y-1.5 pt-2">
              <div className="text-[10px] font-mono uppercase text-slate-400">Included Platforms & Bridges</div>
              {stack.appIds.map((appId) => {
                const app = findEcosystemApp(appId);
                return (
                  <div key={appId} className="flex items-center gap-2 text-xs text-slate-200">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ background: app.color, boxShadow: `0 0 6px ${app.color}` }}
                    />
                    <strong className="text-white">{app.name}</strong>
                    <span className="text-slate-400 truncate">— {app.tagline}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10">
            {checkoutError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200">
                {checkoutError}
              </div>
            )}
            <button
              type="button"
              disabled={isCheckingOut}
              onClick={handleProvision}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              {isCheckingOut ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>REDIRECTING TO STRIPE...</span>
                </>
              ) : (
                <>
                  <span>PROCEED TO CHECKOUT (+1,000 CR ON ACTIVATION)</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
