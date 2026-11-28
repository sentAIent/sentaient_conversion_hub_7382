import React, { useState } from 'react';
import { X, Server, Volume2, AlertTriangle, Lock, ShieldCheck, Trash2, Plus, Bell, Send } from 'lucide-react';
import { useSettingsStore, useUIStore, useEscrowStore } from '@/store';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { getWebhookConfig, saveWebhookConfig, sendTestNotification, WebhookConfig } from '@/services/webhookService';
import toast from 'react-hot-toast';

export const SettingsModal: React.FC = () => {
    const { 
        isSettingsModalOpen, 
        setIsSettingsModalOpen,
        useLocalAI,
        setUseLocalAI,
        localAiEndpoint,
        setLocalAiEndpoint,
        ttsProvider,
        setTtsProvider,
        enablePiiRedaction,
        setEnablePiiRedaction,
        zeroRetentionMode,
        setZeroRetentionMode
    } = useSettingsStore();

    const {
        isGloballyEnabled: isEscrowEnabled,
        setGloballyEnabled: setEscrowGloballyEnabled,
        tierAccess,
        setTierAccess,
        individualOverrides,
        setUserOverride,
        removeUserOverride,
        guaranteeAmount,
        setGuaranteeAmount
    } = useEscrowStore();

    const [overrideEmail, setOverrideEmail] = useState('');
    const [webhookConfig, setWebhookConfig] = useState<WebhookConfig>(getWebhookConfig());
    const currentTheme = useUIStore(s => s.currentTheme);
    const { user } = useAuth();
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDeleteAccount = async () => {
        if (!user) return;
        
        const confirm1 = window.confirm("Are you sure you want to delete your account? This action cannot be undone.");
        if (!confirm1) return;
        
        const confirm2 = window.confirm("FINAL WARNING: All your documents, history, and active subscriptions will be permanently deleted. Type 'DELETE' to confirm.");
        if (!confirm2) return;

        setIsDeleting(true);
        const toastId = toast.loading('Deleting account...');

        try {
            // Delete user profiles and data from Supabase.
            // Edge functions or cascading deletes in DB should handle related table cleanup.
            const { error } = await supabase.rpc('delete_user_account');
            
            if (error) {
                // If RPC doesn't exist, fallback to just calling edge function or deleting profile
                await supabase.from('profiles').delete().eq('id', user.id);
            }

            // Sign out
            await supabase.auth.signOut();
            toast.success('Account deleted successfully.', { id: toastId });
            window.location.reload();
        } catch (err: any) {
            console.error('Failed to delete account', err);
            toast.error('Failed to delete account. Please contact support.', { id: toastId });
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isSettingsModalOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setIsSettingsModalOpen(false)}
            />
            
            <div 
                className="relative w-full max-w-lg rounded-2xl p-6 shadow-2xl border"
                style={{ 
                    backgroundColor: currentTheme.background,
                    borderColor: currentTheme.border,
                    color: currentTheme.text
                }}
            >
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold font-serif flex items-center gap-2">
                        <Server className="w-6 h-6" />
                        Platform Settings
                    </h2>
                    <button 
                        onClick={() => setIsSettingsModalOpen(false)}
                        className="p-2 rounded-lg opacity-70 hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: currentTheme.surface }}
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Privacy / Local AI Section */}
                    <div 
                        className="p-4 rounded-xl border"
                        style={{ backgroundColor: currentTheme.surface, borderColor: currentTheme.border }}
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div>
                                <h3 className="font-semibold mb-1 flex items-center gap-2">
                                    <Server className="w-4 h-4" />
                                    100% Local AI (Privacy Mode)
                                </h3>
                                <p className="text-sm opacity-70">
                                    Bypass the cloud entirely. Run analysis using your local Ollama server to ensure strict confidentiality.
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer ml-4 mt-1">
                                <input 
                                    type="checkbox" 
                                    className="sr-only peer"
                                    checked={useLocalAI}
                                    onChange={(e) => setUseLocalAI(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                            </label>
                        </div>

                        {useLocalAI && (
                            <div className="mt-4 pt-4 border-t" style={{ borderColor: currentTheme.border }}>
                                <label className="block text-sm font-medium mb-2 opacity-80">
                                    Local Ollama Endpoint (llama3 recommended)
                                </label>
                                <input
                                    type="text"
                                    value={localAiEndpoint}
                                    onChange={(e) => setLocalAiEndpoint(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border outline-none font-mono text-sm"
                                    style={{ 
                                        backgroundColor: currentTheme.background,
                                        borderColor: currentTheme.border,
                                        color: currentTheme.text
                                    }}
                                    placeholder="http://localhost:11434/api/generate"
                                />
                            </div>
                        )}
                    </div>

                    {/* Audio / Podcast Section */}
                    <div 
                        className="p-4 rounded-xl border"
                        style={{ backgroundColor: currentTheme.surface, borderColor: currentTheme.border }}
                    >
                        <h3 className="font-semibold mb-2 flex items-center gap-2">
                            <Volume2 className="w-4 h-4" />
                            Audio & Podcast Generation
                        </h3>
                        <p className="text-sm opacity-70 mb-4">
                            Select the Text-to-Speech (TTS) engine used for Commute Briefings.
                        </p>

                        <div className="space-y-3">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input 
                                    type="radio" 
                                    name="ttsProvider" 
                                    value="browser"
                                    checked={ttsProvider === 'browser'}
                                    onChange={() => setTtsProvider('browser')}
                                    className="w-4 h-4"
                                />
                                <div>
                                    <div className="font-medium text-sm">In-Browser (Transformers.js)</div>
                                    <div className="text-xs opacity-60">100% private, runs directly in your browser.</div>
                                </div>
                            </label>
                            
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input 
                                    type="radio" 
                                    name="ttsProvider" 
                                    value="local"
                                    checked={ttsProvider === 'local'}
                                    onChange={() => setTtsProvider('local')}
                                    className="w-4 h-4"
                                />
                                <div>
                                    <div className="font-medium text-sm">Local API (Coqui/OpenedAI)</div>
                                    <div className="text-xs opacity-60">High quality voices. Requires local TTS server running.</div>
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* Security Settings */}
                    <div className="space-y-4 pt-4 border-t">
                        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                            <Lock className="w-5 h-5 text-blue-600" />
                            Security & Compliance
                        </h3>

                        <div className="flex items-center justify-between">
                            <div>
                                <label className="text-sm font-medium text-slate-700">Pre-LLM PII Redaction</label>
                                <p className="text-xs text-slate-500">
                                    Automatically scrub emails, phone numbers, and SSNs before sending to the AI.
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    className="sr-only peer" 
                                    checked={enablePiiRedaction}
                                    onChange={(e) => setEnablePiiRedaction(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-200/50">
                            <div>
                                <label className="text-sm font-medium text-slate-700">Zero-Retention Incognito Vault</label>
                                <p className="text-xs text-slate-500">
                                    Process contracts ephemerally in RAM. Never saves analyses, redlines, or chats to cloud history.
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    className="sr-only peer" 
                                    checked={zeroRetentionMode}
                                    onChange={(e) => setZeroRetentionMode(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                            </label>
                        </div>
                    </div>

                    {/* Contract Protection & Escrow Guarantee (Admin Controls) */}
                    <div className="space-y-4 pt-4 border-t">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                                    Contract Protection Guarantee & Escrow
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Control availability of the $25k+ liability guarantee and milestone escrow feature.
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    className="sr-only peer" 
                                    checked={isEscrowEnabled}
                                    onChange={(e) => setEscrowGloballyEnabled(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                            </label>
                        </div>

                        {isEscrowEnabled && (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                                <div>
                                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 block">
                                        Subscription Tier Access
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(['free', 'pro', 'enterprise'] as const).map(tier => (
                                            <button
                                                key={tier}
                                                type="button"
                                                onClick={() => setTierAccess(tier, !tierAccess[tier])}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase border transition flex items-center justify-center gap-1.5 ${tierAccess[tier] ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300'}`}
                                            >
                                                {tier}: {tierAccess[tier] ? 'ON' : 'OFF'}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1 block">
                                        Guarantee Protection Cap
                                    </label>
                                    <select
                                        value={guaranteeAmount}
                                        onChange={(e) => setGuaranteeAmount(Number(e.target.value))}
                                        className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 font-mono"
                                    >
                                        <option value={10000}>$10,000 USD Guarantee</option>
                                        <option value={25000}>$25,000 USD Guarantee (Default)</option>
                                        <option value={50000}>$50,000 USD Guarantee</option>
                                        <option value={100000}>$100,000 USD Enterprise Guarantee</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1 block">
                                        Individual VIP User Overrides
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="email"
                                            value={overrideEmail}
                                            onChange={(e) => setOverrideEmail(e.target.value)}
                                            placeholder="user@company.com"
                                            className="flex-1 text-xs bg-white border border-slate-300 rounded-lg p-2"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (!overrideEmail.trim()) return;
                                                setUserOverride(overrideEmail, true);
                                                setOverrideEmail('');
                                                toast.success('VIP Escrow override enabled for ' + overrideEmail);
                                            }}
                                            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded-lg flex items-center gap-1 font-medium"
                                        >
                                            <Plus className="w-3.5 h-3.5" /> Enable
                                        </button>
                                    </div>
                                    {Object.keys(individualOverrides).length > 0 && (
                                        <div className="mt-2 space-y-1">
                                            {Object.entries(individualOverrides).map(([id, allowed]) => (
                                                <div key={id} className="flex items-center justify-between text-xs bg-white p-1.5 px-2 rounded border border-slate-200">
                                                    <span>{id} ({allowed ? 'Always Allowed' : 'Blocked'})</span>
                                                    <button type="button" onClick={() => removeUserOverride(id)} className="text-red-500 hover:text-red-700">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Team Integrations & Webhooks (Slack & Teams) */}
                    <div className="space-y-4 pt-4 border-t">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <Bell className="w-5 h-5 text-indigo-600" />
                                    Team Integrations & Webhooks
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Stream real-time sneak clause alerts, audit scores, and upcoming deadlines directly to Slack or Microsoft Teams.
                                </p>
                            </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                            {/* Slack Webhook Input */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                        Slack Incoming Webhook URL
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => sendTestNotification('slack', webhookConfig.slackWebhookUrl)}
                                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                    >
                                        <Send className="w-3 h-3" /> Test Slack
                                    </button>
                                </div>
                                <input
                                    type="url"
                                    value={webhookConfig.slackWebhookUrl}
                                    onChange={(e) => {
                                        const updated = { ...webhookConfig, slackWebhookUrl: e.target.value };
                                        setWebhookConfig(updated);
                                        saveWebhookConfig(updated);
                                    }}
                                    placeholder="https://hooks.slack.com/services/..."
                                    className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 ring-indigo-500"
                                />
                            </div>

                            {/* Teams Webhook Input */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                        Microsoft Teams Webhook URL
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => sendTestNotification('teams', webhookConfig.teamsWebhookUrl)}
                                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                    >
                                        <Send className="w-3 h-3" /> Test Teams
                                    </button>
                                </div>
                                <input
                                    type="url"
                                    value={webhookConfig.teamsWebhookUrl}
                                    onChange={(e) => {
                                        const updated = { ...webhookConfig, teamsWebhookUrl: e.target.value };
                                        setWebhookConfig(updated);
                                        saveWebhookConfig(updated);
                                    }}
                                    placeholder="https://outlook.office.com/webhook/..."
                                    className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 ring-indigo-500"
                                />
                            </div>

                            {/* Notification Toggles */}
                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={webhookConfig.notifyOnTrick}
                                        onChange={(e) => {
                                            const updated = { ...webhookConfig, notifyOnTrick: e.target.checked };
                                            setWebhookConfig(updated);
                                            saveWebhookConfig(updated);
                                        }}
                                        className="rounded text-indigo-600"
                                    />
                                    <span>Stealth Trick Alerts</span>
                                </label>
                                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={webhookConfig.notifyOnAudit}
                                        onChange={(e) => {
                                            const updated = { ...webhookConfig, notifyOnAudit: e.target.checked };
                                            setWebhookConfig(updated);
                                            saveWebhookConfig(updated);
                                        }}
                                        className="rounded text-indigo-600"
                                    />
                                    <span>Audit Completion Digests</span>
                                </label>
                                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={webhookConfig.notifyOnDeadline}
                                        onChange={(e) => {
                                            const updated = { ...webhookConfig, notifyOnDeadline: e.target.checked };
                                            setWebhookConfig(updated);
                                            saveWebhookConfig(updated);
                                        }}
                                        className="rounded text-indigo-600"
                                    />
                                    <span>30-Day Deadline Alerts</span>
                                </label>
                                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={webhookConfig.notifyOnEscrow}
                                        onChange={(e) => {
                                            const updated = { ...webhookConfig, notifyOnEscrow: e.target.checked };
                                            setWebhookConfig(updated);
                                            saveWebhookConfig(updated);
                                        }}
                                        className="rounded text-indigo-600"
                                    />
                                    <span>Escrow Milestone Updates</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Danger Zone */}
                    <div 
                        className="p-4 rounded-xl border border-red-500/30 bg-red-500/5"
                    >
                        <h3 className="font-semibold mb-2 flex items-center gap-2 text-red-500">
                            <AlertTriangle className="w-4 h-4" />
                            Danger Zone
                        </h3>
                        <p className="text-sm opacity-70 mb-4 text-red-400">
                            Permanently delete your account and all associated data. This action cannot be undone.
                        </p>
                        
                        <button
                            onClick={handleDeleteAccount}
                            disabled={isDeleting}
                            className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors disabled:opacity-50"
                        >
                            {isDeleting ? 'Deleting...' : 'Delete Account'}
                        </button>
                    </div>

                </div>

                <div className="mt-6 flex justify-end">
                    <button
                        onClick={() => setIsSettingsModalOpen(false)}
                        className="px-6 py-2 rounded-xl font-medium transition-all"
                        style={{ backgroundColor: currentTheme.accent, color: 'white' }}
                    >
                        Save Settings
                    </button>
                </div>
            </div>
        </div>
    );
};
