import Link from "next/link";
import Image from "next/image";
import logoImg from "../../public/logo.png";

const bullets = [
  {
    icon: "🎯",
    heading: "Bounty Management",
    items: [
      "Create performance-based reward campaigns for UGC influencers",
      "Your bounties appear directly in the hyper-local TikTok-style feed",
      "Stripe-powered checkout — fund bounties securely, no manual invoicing",
    ],
  },
  {
    icon: "📣",
    heading: "End-to-End UGC Loop",
    items: [
      "Fund bounties to incentivize local content creation",
      "Users create and share authentic videos about your brand",
      "You get viral local visibility and measurable foot traffic",
    ],
  },
  {
    icon: "🏪",
    heading: "Storefront Builder",
    items: [
      "List products and services directly to an engaged local audience",
      "Manage your entire physical storefront presence from one clean portal",
      "Connect your brand with thousands of users in your exact target market",
    ],
  },
  {
    icon: "💰",
    heading: "Wallet & Analytics",
    items: [
      "Track impression analytics — reach, active bounties, and claims at a glance",
      "Full budget controls with real-time spend visibility per campaign",
      "DAU/MAU and engagement telemetry tied directly to your campaigns",
    ],
  },
];

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-black text-white font-sans">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-5 border-b border-white/10 backdrop-blur-sm sticky top-0 z-30 bg-black/80">
        <div className="flex items-center gap-3">
          <Image
            src={logoImg}
            alt="Icebreaker logo"
            width={36}
            height={36}
            className="rounded-xl"
            priority
          />
          <span className="text-xl font-bold tracking-tight">Icebreaker Business</span>
        </div>
        <nav className="flex items-center gap-6">
          <Link
            href="/login"
            className="text-sm font-medium text-white/70 hover:text-white transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/dashboard"
            className="text-sm font-medium bg-white text-black px-4 py-2 rounded-full hover:bg-white/90 transition-colors"
          >
            Go to Dashboard
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative flex flex-col items-center justify-center text-center px-6 py-28 overflow-hidden">
        {/* Semi-transparent hero logo watermark */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
          aria-hidden="true"
        >
          <Image
            src={logoImg}
            alt=""
            width={560}
            height={560}
            className="opacity-[0.06]"
            priority
          />
        </div>

        {/* Radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 70% 50% at 50% 60%, rgba(0,255,204,0.07) 0%, transparent 70%)",
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#00ffcc]/30 bg-[#00ffcc]/10 text-[#00ffcc] text-sm font-semibold mb-8 tracking-wide">
            🐝 Hyper-Local Commerce Platform
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-white/50 mb-6 leading-[1.1]">
            Turn local creators into<br />your marketing engine.
          </h1>

          <p className="text-lg md:text-xl text-white/55 max-w-2xl mx-auto mb-10 leading-relaxed">
            Icebreaker Business connects your venue or brand with thousands in your exact target market. Run Swarm Campaigns, post Bounties to reward UGC influencers, and manage your Storefront — all
            from one powerful dashboard.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/dashboard"
              className="px-8 py-4 rounded-full bg-gradient-to-r from-[#00ffcc] to-[#3b82f6] text-black font-bold text-lg hover:opacity-90 transition-opacity"
            >
              Launch Campaign
            </Link>
            <Link
              href="/dashboard/storefront"
              className="px-8 py-4 rounded-full border border-white/20 text-white font-bold text-lg hover:bg-white/5 transition-colors"
            >
              Manage Storefront
            </Link>
          </div>

          {/* Founder's Promotion Alert */}
          <div className="mt-10 pt-8 border-t border-white/10 flex flex-col items-center">
            <div className="inline-flex items-center justify-center bg-[#00ffcc]/10 border border-[#00ffcc]/30 px-3 py-1 rounded-full mb-3">
              <span className="text-[#00ffcc] font-bold text-xs uppercase tracking-widest">🔥 Founder's Promotion</span>
            </div>
            <p className="text-white font-medium text-lg mb-2">100% Free Enterprise Software</p>
            <p className="text-white/50 text-sm max-w-lg leading-relaxed">
              Get our marketing suite completely free when you join today. You only pay to fund your creator Bounties. 
              Price increases to <span className="text-white font-semibold line-through opacity-70">$99/mo</span> for new businesses after we reach 10,000 local users.
            </p>
          </div>
        </div>
      </section>

      {/* Marketing bullets */}
      <section className="px-6 pb-24 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {bullets.map((section) => (
            <div
              key={section.heading}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 hover:border-white/20 transition-colors"
            >
              <div className="flex items-center gap-3 mb-5">
                <span className="text-2xl">{section.icon}</span>
                <h2 className="text-xl font-bold text-white">{section.heading}</h2>
              </div>
              <ul className="space-y-3">
                {section.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-white/60 text-sm leading-relaxed">
                    <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#00ffcc] shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Nightlife Simulator & Trust Hub */}
      <section className="max-w-6xl mx-auto px-8 pb-20">
        <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-8 md:p-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold mb-2">
                Interactive Simulator &amp; Trust Hub
              </p>
              <h2 className="text-2xl md:text-3xl font-bold">
                Preview Live Venue Economics &amp; Compliance
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <a href="/privacy.html" className="px-3 py-1.5 rounded-full border border-white/15 hover:border-purple-400 transition">
                Privacy Policy
              </a>
              <a href="/terms.html" className="px-3 py-1.5 rounded-full border border-white/15 hover:border-purple-400 transition">
                Terms of Service
              </a>
              <a href="/llms.txt" className="px-3 py-1.5 rounded-full border border-white/15 hover:border-purple-400 transition">
                AI Citability (llms.txt)
              </a>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-white/10 bg-black/40 p-5">
              <div className="text-sm text-white/60 mb-1">Table Quorum Simulation</div>
              <div className="text-2xl font-bold text-emerald-400">4 / 4 Guests Locked</div>
              <p className="text-xs text-white/50 mt-2">
                Auto-triggers 15% bottle threshold reward + express bar routing when quorum completes.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/40 p-5">
              <div className="text-sm text-white/60 mb-1">Express Drink Queue</div>
              <div className="text-2xl font-bold text-purple-400">~2m 10s Avg Prep</div>
              <p className="text-xs text-white/50 mt-2">
                Priority pickup window with real-time GraphQL subscription updates and zero tab friction.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/40 p-5">
              <div className="text-sm text-white/60 mb-1">App Store &amp; GDPR Ready</div>
              <div className="text-2xl font-bold text-sky-400">RLS + SIWA + Export</div>
              <p className="text-xs text-white/50 mt-2">
                Row-level tenant isolation, explicit AI consent gate, content reporting, and 1-click data export.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t border-white/10 py-8 px-8 flex items-center justify-between text-white/40 text-sm">
        <div className="flex items-center gap-2">
          <Image src={logoImg} alt="Icebreaker" width={20} height={20} className="opacity-60" />
          <span>© 2025 Icebreaker Business</span>
        </div>
        <Link href="/dashboard" className="text-[#00ffcc] hover:opacity-80 font-medium transition-opacity">
          Go to Dashboard →
        </Link>
      </footer>
    </div>
  );
}
