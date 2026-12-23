import React, { useMemo, useState } from 'react';
import { CheckCircle2, Palette, Plus, Save, ShieldAlert } from 'lucide-react';
import { saveBrandProfileClient } from '../../services/autopilotPlannerApi';

const HERO_GALLERY = [
  'public/sentaient_cobalt_prism_keyart.jpg',
  'public/human_centered_apps_hero.jpg',
  'public/fantasyquant_tunnel_lights_keyart.jpg',
  'public/fantasy_quant_stadium.jpg',
  'public/mindwave_focus_keyart.jpg',
  'public/mindwave_calm_sanctuary.jpg',
  'public/mindwave_sleep_waves.jpg',
  'public/sphinx_storm_radar_keyart.jpg',
  'public/sphinx_perimeter_night_keyart.jpg',
  'public/pyramid_venture_glass_keyart.jpg',
  'public/pyramid_copper_studio_keyart.jpg',
  'public/autopilot_editorial_studio_keyart.jpg',
  'public/autopilot_kinetic_light_keyart.jpg',
  'public/lightspeed_quantum_amber_keyart.jpg',
  'public/hologram_f35.jpg',
  'public/liquid_treasury_ocean.jpg',
  'public/legal_eagle_courtroom_bg.jpg',
  'public/emotional_ai_hero.jpg',
  'public/hero_slide_icebreaker.jpg',
  'public/hero_slide_interstellar.jpg',
  'public/deep_space_bg.png',
  'public/contango_quantum_core.jpg',
  'public/autopilot_command_center.jpg',
  'public/elevate_action_hero.jpg',
  'public/elevate_survival_storm.jpg',
  'public/elevate_cliff_drop.jpg',
];

const LOGO_GALLERY = [
  'public/sentaient_logo_final.png',
  'public/fantasyquant_logo_final.png',
  'public/mindwave-lotus-clean.png',
  'public/icebreaker_logo.png',
  'public/maya_logo_final.png',
  'public/legal_eagle_logo.png',
  'public/lightspeed_logo_final.png',
  'public/interstellar_logo_final.png',
  'public/sphinx_logo_final.png',
  'public/autopilot_logo.png',
  'public/autopilot_logo_1024_dark.png',
];

function toPublicPath(assetPath) {
  return `/${String(assetPath || '').replace(/^public\//, '').replace(/^\/+/, '')}`;
}

export default function AutopilotBrandStudio({
  brandProfiles = {},
  onSaveBrandProfile,
}) {
  const brandKeys = Object.keys(brandProfiles);
  const [selectedId, setSelectedId] = useState(brandKeys[0] || 'sentaient');
  const [draft, setDraft] = useState(() => brandProfiles[brandKeys[0] || 'sentaient'] || null);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [newOfferLabel, setNewOfferLabel] = useState('');
  const [newOfferType, setNewOfferType] = useState('paid');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleSelectBrand = (id) => {
    setSelectedId(id);
    setDraft(structuredClone(brandProfiles[id]));
    setStatusMsg(null);
  };

  const handleCreateNewClientBrand = () => {
    const slug = `client_${Date.now().toString(36).slice(-4)}`;
    const fresh = {
      id: slug,
      name: 'New Client Brand',
      clientType: 'client',
      riskTier: 'medium',
      audienceSegment: 'b2b_executive',
      webUrl: 'https://sentaient.com',
      category: 'Enterprise AI Solutions',
      theme: {
        accentHex: '#38BDF8',
        bgHex: '#070D1B',
        footerStyle: 'editorial_glass',
        badgeText: 'CLIENT SPOTLIGHT',
      },
      assets: {
        logoAsset: 'public/sentaient_logo_final.png',
        heroAsset: 'public/sentaient_cobalt_prism_keyart.jpg',
        autoGenerateBackgrounds: true,
        approvedGallery: ['public/sentaient_cobalt_prism_keyart.jpg', 'public/human_centered_apps_hero.jpg'],
      },
      verifiedOffers: [],
      approvedFacts: ['Verified capability data point #1'],
      approvedCtas: ['LEARN MORE ON THE WEB'],
      forbiddenClaims: ['sign up free', 'free trial', 'guaranteed results'],
      voiceGuidelines: 'Clear, factual client voice aligned to brand compliance.',
      hashtags: ['#Innovation', '#AI'],
      approvalPolicy: {
        approvalMode: 'always',
        approverName: 'Client Approver',
        preferredChannels: ['email', 'sms', 'app'],
        email: '',
        phone: '',
      },
      socialAccounts: {
        facebookPageIds: [],
        instagramAccountIds: [],
        linkedinAuthorUrn: '',
        telegramChatIds: [],
        alsoPostToDefault: false,
      },
    };
    setSelectedId(slug);
    setDraft(fresh);
    onSaveBrandProfile(fresh);
    setStatusMsg('Created new client brand profile draft — customize theme, offers & approver below and click Save.');
  };

  const handleAddOffer = () => {
    if (!newOfferLabel.trim() || !draft) return;
    const offer = {
      id: `offer_${Date.now().toString(36)}`,
      label: newOfferLabel.trim(),
      type: newOfferType,
      active: true,
    };
    setDraft({
      ...draft,
      verifiedOffers: [...(draft.verifiedOffers || []), offer],
    });
    setNewOfferLabel('');
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setStatusMsg(null);
    onSaveBrandProfile(draft);
    const res = await saveBrandProfileClient(draft);
    setSaving(false);
    setStatusMsg(
      res.persistedRemote
        ? `Saved "${draft.name}" to Supabase & browser.`
        : `Saved "${draft.name}" locally.`
    );
  };

  const previewAccent = draft?.theme?.accentHex || '#00D4FF';
  const previewBg = draft?.theme?.bgHex || '#05070E';
  const previewBadge = draft?.theme?.badgeText || draft?.category || 'BRAND SPOTLIGHT';
  const activeGallery = useMemo(() => {
    const g = Array.isArray(draft?.assets?.approvedGallery) && draft.assets.approvedGallery.length > 0
      ? draft.assets.approvedGallery
      : [draft?.assets?.heroAsset].filter(Boolean);
    return g.length > 0 ? g : HERO_GALLERY.slice(0, 3);
  }, [draft?.assets?.approvedGallery, draft?.assets?.heroAsset]);
  const previewHero = useMemo(
    () => toPublicPath(activeGallery[previewIdx % activeGallery.length] || draft?.assets?.heroAsset),
    [activeGallery, previewIdx, draft?.assets?.heroAsset]
  );
  const previewLogo = useMemo(() => toPublicPath(draft?.assets?.logoAsset), [draft?.assets?.logoAsset]);

  if (!draft) return null;

  return (
    <div className="space-y-6">
      {/* Brand Switcher Bar */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
              <Palette className="w-4 h-4" /> Brand Studio • Theme, Logos, Data &amp; Verified Offers
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Customize Any SentAIent App or External Client Brand
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCreateNewClientBrand}
            className="px-4 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/45 text-xs font-bold text-indigo-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Client Brand Profile
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {brandKeys.map((k) => {
            const b = brandProfiles[k];
            const active = selectedId === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => handleSelectBrand(k)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-2 ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: b?.theme?.accentHex || '#38BDF8' }}
                />
                <span>{b?.name || k}</span>
                {b?.clientType === 'client' && (
                  <span className="text-[9px] font-mono uppercase px-1.5 rounded bg-amber-500/20 text-amber-200">
                    Client
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Editor + Live Visual 4:5 Card Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-5">
          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-slate-300 font-semibold block">Brand Display Name</span>
              <input
                type="text"
                value={draft.name || ''}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Workspace Type</span>
              <select
                value={draft.clientType || 'internal'}
                onChange={(e) => setDraft({ ...draft, clientType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="internal">Internal (SentAIent)</option>
                <option value="client">External Client</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Risk Tier</span>
              <select
                value={draft.riskTier || 'low'}
                onChange={(e) => setDraft({ ...draft, riskTier: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High (Regulated/Strict)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Destination Website URL</span>
              <input
                type="url"
                value={draft.webUrl || ''}
                onChange={(e) => setDraft({ ...draft, webUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Editorial Badge Label</span>
              <input
                type="text"
                value={draft.theme?.badgeText || ''}
                onChange={(e) =>
                  setDraft({ ...draft, theme: { ...(draft.theme || {}), badgeText: e.target.value } })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          </div>

          {/* Theme Colors & Approved Logos/Heroes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Accent Color</span>
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700">
                <input
                  type="color"
                  value={previewAccent}
                  onChange={(e) =>
                    setDraft({ ...draft, theme: { ...(draft.theme || {}), accentHex: e.target.value } })
                  }
                  className="w-7 h-7 rounded bg-transparent cursor-pointer"
                />
                <span className="font-mono text-white">{previewAccent}</span>
              </div>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Background Tint</span>
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700">
                <input
                  type="color"
                  value={previewBg}
                  onChange={(e) =>
                    setDraft({ ...draft, theme: { ...(draft.theme || {}), bgHex: e.target.value } })
                  }
                  className="w-7 h-7 rounded bg-transparent cursor-pointer"
                />
                <span className="font-mono text-white">{previewBg}</span>
              </div>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Brand Logo Asset</span>
              <select
                value={draft.assets?.logoAsset || ''}
                onChange={(e) =>
                  setDraft({ ...draft, assets: { ...(draft.assets || {}), logoAsset: e.target.value } })
                }
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                {LOGO_GALLERY.map((l) => (
                  <option key={l} value={l}>
                    {l.replace('public/', '')}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Hero Artwork Asset</span>
              <select
                value={draft.assets?.heroAsset || ''}
                onChange={(e) => {
                  setPreviewIdx(0);
                  setDraft({ ...draft, assets: { ...(draft.assets || {}), heroAsset: e.target.value } });
                }}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                {HERO_GALLERY.map((h) => (
                  <option key={h} value={h}>
                    {h.replace('public/', '')}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={draft.assets?.autoGenerateBackgrounds !== false}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  assets: { ...(draft.assets || {}), autoGenerateBackgrounds: e.target.checked },
                })
              }
              className="mt-0.5 w-4 h-4 accent-cyan-400"
            />
            <span className="space-y-0.5">
              <span className="block font-bold text-white">
                Auto-Generate / Rotate Unique Background Per Post (Logos Stay Locked)
              </span>
              <span className="block text-[11px] text-slate-400">
                Automatically swaps bespoke zero-text key art on every new post while keeping this brand&apos;s logo &amp; identity locked.
              </span>
            </span>
          </label>

          {/* Verified Offers Registry */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-emerald-300 uppercase font-bold">
                Verified Promotional Offers (Zero Unverified &ldquo;Free&rdquo; Claims)
              </span>
              <span className="text-[11px] text-slate-400">
                {(draft.verifiedOffers || []).filter((o) => o.active).length} Active
              </span>
            </div>

            {(draft.verifiedOffers || []).length === 0 ? (
              <p className="text-slate-400">
                No active promotional offers — rules automatically block &ldquo;free signup&rdquo; or discount claims.
              </p>
            ) : (
              <div className="space-y-1.5">
                {draft.verifiedOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2"
                  >
                    <div>
                      <span className="font-bold text-white">{offer.label}</span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px]">
                        {offer.type}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          verifiedOffers: draft.verifiedOffers.map((o) =>
                            o.id === offer.id ? { ...o, active: !o.active } : o
                          ),
                        })
                      }
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        offer.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {offer.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <input
                type="text"
                value={newOfferLabel}
                onChange={(e) => setNewOfferLabel(e.target.value)}
                placeholder="e.g., 14-Day Executive Pilot or Early Access Tier"
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
              <select
                value={newOfferType}
                onChange={(e) => setNewOfferType(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                <option value="paid">Paid Tier</option>
                <option value="demo">Executive Demo</option>
                <option value="free_trial">Free Trial</option>
                <option value="free_tier">Free Tier</option>
                <option value="waitlist">Waitlist</option>
              </select>
              <button
                type="button"
                onClick={handleAddOffer}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold cursor-pointer"
              >
                + Add Offer
              </button>
            </div>
          </div>

          {/* Approved Data Facts, Forbidden Claims & Client Approver */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Approved Data &amp; Product Facts (one per line)</span>
              <textarea
                rows={3}
                value={(draft.approvedFacts || []).join('\n')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    approvedFacts: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Forbidden Claims (comma-separated)</span>
              <textarea
                rows={3}
                value={(draft.forbiddenClaims || []).join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    forbiddenClaims: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Primary CTA Footer</span>
              <input
                type="text"
                value={draft.approvedCtas?.[0] || ''}
                onChange={(e) => setDraft({ ...draft, approvedCtas: [e.target.value] })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Approver Name</span>
              <input
                type="text"
                value={draft.approvalPolicy?.approverName || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    approvalPolicy: { ...(draft.approvalPolicy || {}), approverName: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold block">Approval Requirement</span>
              <select
                value={draft.approvalPolicy?.approvalMode || 'always'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    approvalPolicy: { ...(draft.approvalPolicy || {}), approvalMode: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="always">Always Require Approval</option>
                <option value="high_risk_only">High-Risk &amp; New Offers</option>
                <option value="auto_after_plan">Auto-Publish Approved Plan</option>
              </select>
            </label>
          </div>

          {/* Social Account Routing (Multi-Account Direct API) */}
          <div className="rounded-xl bg-slate-950/75 border border-cyan-500/25 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-mono uppercase text-cyan-300 font-bold">
                Social Account Routing (Multi-Account Direct API • $0/mo)
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Leave blank to use SentAIent default accounts
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-300 font-semibold block">Facebook Page ID(s)</span>
                <input
                  type="text"
                  placeholder="e.g. 215095011697482, 998877665544"
                  value={(draft.socialAccounts?.facebookPageIds || []).join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      socialAccounts: {
                        ...(draft.socialAccounts || {}),
                        facebookPageIds: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300 font-semibold block">Instagram Business ID(s) (1784...)</span>
                <input
                  type="text"
                  placeholder="e.g. 17841467094169108"
                  value={(draft.socialAccounts?.instagramAccountIds || []).join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      socialAccounts: {
                        ...(draft.socialAccounts || {}),
                        instagramAccountIds: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300 font-semibold block">LinkedIn Author URN (optional override)</span>
                <input
                  type="text"
                  placeholder="urn:li:organization:103042291"
                  value={draft.socialAccounts?.linkedinAuthorUrn || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      socialAccounts: {
                        ...(draft.socialAccounts || {}),
                        linkedinAuthorUrn: e.target.value.trim(),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300 font-semibold block">Telegram Channel / Chat ID(s)</span>
                <input
                  type="text"
                  placeholder="e.g. @sentaient, 1475885654"
                  value={(draft.socialAccounts?.telegramChatIds || []).join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      socialAccounts: {
                        ...(draft.socialAccounts || {}),
                        telegramChatIds: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={Boolean(draft.socialAccounts?.alsoPostToDefault)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialAccounts: {
                      ...(draft.socialAccounts || {}),
                      alsoPostToDefault: e.target.checked,
                    },
                  })
                }
                className="rounded border-slate-600 bg-slate-900 text-cyan-400"
              />
              <span>Also cross-post to SentAIent default FB/IG/Telegram accounts (<code className="text-cyan-300">alsoPostToDefault</code>)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {statusMsg ? (
              <span className="text-xs text-emerald-300 flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> {statusMsg}
              </span>
            ) : (
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-cyan-300" /> Live theme, logo &amp; fact changes apply to new renders immediately.
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Brand Profile'}
            </button>
          </div>
        </div>

        {/* Live 4:5 Card Theme & Logo Preview */}
        <div className="xl:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-mono text-cyan-300 uppercase">
              Logo Locked • Auto-Rotating Backdrop ({(previewIdx % activeGallery.length) + 1}/{activeGallery.length})
            </div>
            <button
              type="button"
              onClick={() => setPreviewIdx((n) => n + 1)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500/40 text-[10px] font-mono font-bold text-cyan-200 hover:border-cyan-400 cursor-pointer"
            >
              Cycle Backdrop
            </button>
          </div>
          <div
            className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden border border-slate-700 flex flex-col justify-between p-5"
            style={{ backgroundColor: previewBg }}
          >
            <img
              src={previewHero}
              alt={draft.name}
              className="absolute inset-0 w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/20 to-black/95" />

            {/* Top Row */}
            <div className="relative z-10 flex items-start justify-between gap-2">
              <span
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase border bg-slate-950/85"
                style={{ color: previewAccent, borderColor: previewAccent }}
              >
                {previewBadge}
              </span>
              <div
                className="w-12 h-12 rounded-xl bg-slate-950/90 border p-1.5 flex items-center justify-center shrink-0"
                style={{ borderColor: `${previewAccent}77` }}
              >
                <img src={previewLogo} alt={`${draft.name} logo`} className="w-full h-full object-contain" />
              </div>
            </div>

            {/* Bottom Row */}
            <div className="relative z-10 space-y-3">
              <div>
                <div className="text-[11px] font-mono font-bold tracking-widest uppercase" style={{ color: previewAccent }}>
                  {draft.name}
                </div>
                <div className="text-xl font-extrabold text-white leading-tight mt-1">
                  {draft.approvedFacts?.[0]
                    ? draft.approvedFacts[0].slice(0, 56)
                    : `${draft.name} Intelligence in Your Browser`}
                </div>
                <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                  {draft.voiceGuidelines}
                </p>
              </div>

              <div
                className="rounded-xl bg-slate-950/90 border px-3.5 py-2.5 flex flex-col gap-0.5 relative overflow-hidden"
                style={{ borderColor: `${previewAccent}66` }}
              >
                <span
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                  style={{ backgroundColor: previewAccent }}
                />
                <span className="text-[11px] font-extrabold tracking-wide" style={{ color: previewAccent }}>
                  {draft.approvedCtas?.[0] || `EXPLORE ${String(draft.name || '').toUpperCase()}`}
                </span>
                <span className="text-[11px] font-semibold text-slate-200">
                  {String(draft.webUrl || 'sentaient.com').replace(/^https?:\/\//, '')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
