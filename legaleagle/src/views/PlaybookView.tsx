// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Theme } from '@/types';
import { Save, BookOpen, AlertTriangle, Upload, Check, Sparkles, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { parseDocument } from '@/utils/documentParser';

interface PlaybookViewProps {
    currentTheme: Theme;
}

export interface PresetPlaybook {
    id: string;
    title: string;
    category: string;
    description: string;
    rules: string;
}

export const PRESET_PLAYBOOKS: PresetPlaybook[] = [
    {
        id: 'mutual-nda',
        title: 'Standard Mutual NDA Playbook',
        category: 'Confidentiality',
        description: 'Standard Silicon Valley / Enterprise mutual non-disclosure requirements with 2-year sunset and strict trade secret protections.',
        rules: `1. Definition of Confidential Information must be strictly mutual between Disclosing and Receiving party.
2. Standard term of non-disclosure is 2 years from disclosure date; Trade Secrets must be protected in perpetuity or as long as they remain trade secrets under Defend Trade Secrets Act (DTSA).
3. Residuals clauses are strictly prohibited unless strictly limited to unaided visual memory.
4. Injunctions and equitable relief must be available without requirement of posting bond or proving actual financial damages.
5. Governing law must be Delaware, New York, or California with mutual waiver of jury trial.`
    },
    {
        id: 'saas-msa',
        title: 'Enterprise SaaS MSA Playbook',
        category: 'Software & Cloud',
        description: 'Commercial software license & subscription terms defending against unilateral liability and lock-in.',
        rules: `1. Mutual aggregate liability cap strictly capped at 12 months fees paid under the applicable Order Form.
2. Uncapped liability limited strictly to: (a) breach of confidentiality, (b) gross negligence or willful misconduct, and (c) vendor IP indemnification.
3. Vendor IP Indemnification: Vendor must defend and hold harmless Customer against third-party IP infringement claims without dollar cap.
4. Auto-renewal notice window must be at least 30 days prior written notice via email; annual price increases capped at 4% or CPI.
5. Uptime SLA must guarantee minimum 99.9% monthly availability with tiered service credits up to 20% of monthly fee.`
    },
    {
        id: 'dpa',
        title: 'GDPR & CCPA Data Processing Agreement (DPA)',
        category: 'Data Privacy & Security',
        description: 'Strict vendor compliance with GDPR Article 28, Standard Contractual Clauses (SCCs), and CCPA/CPRA service provider rules.',
        rules: `1. Vendor acts strictly as a Data Processor / Service Provider and shall not sell, retain, or share personal data for any purpose other than providing the agreed services.
2. Security incident and data breach notification requirement within 48 hours of confirmed breach.
3. Subprocessor notification: Vendor must provide at least 30 days advance written notice of new subprocessors, granting Customer right to object or terminate.
4. Data deletion: Upon termination, Vendor must securely return or permanently erase all personal data within 30 days and provide written certificate of destruction.
5. Audit rights: Vendor must permit once-annual independent third-party SOC 2 Type II or ISO 27001 audit verification.`
    },
    {
        id: 'offer-letter',
        title: 'Executive Employment & Offer Letter Playbook',
        category: 'HR & Restrictive Covenants',
        description: 'Defends executive recruits against overreaching non-competes, one-sided IP assignment, and unvested cliff traps.',
        rules: `1. Restrictive covenants (non-compete) must comply with local jurisdiction (void per se in CA, MN; reasonable limits in NY, TX).
2. Non-solicitation of employees capped at 12 months maximum with express carve-out for general public recruitment.
3. Inventions and IP assignment must explicitly exempt pre-existing background inventions and personal works developed on employee's own time without company assets.
4. Severance upon termination without Cause: Minimum 6 months base salary plus subsidized COBRA continuation.
5. Equity Acceleration: Double-trigger acceleration of unvested options/RSUs upon Change of Control followed by involuntary termination.`
    }
];

export const PlaybookView: React.FC<PlaybookViewProps> = ({ currentTheme }) => {
    const { profile } = useAuth();
    const [rulesText, setRulesText] = useState('');
    const [activePreset, setActivePreset] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (profile?.current_team_id) {
            fetchPlaybook(profile.current_team_id);
        } else {
            // Default to Mutual NDA if no cloud profile
            setRulesText(PRESET_PLAYBOOKS[0].rules);
            setActivePreset('mutual-nda');
        }
    }, [profile?.current_team_id]);

    const fetchPlaybook = async (teamId: string) => {
        setLoading(true);
        const { data, error } = await supabase
            .from('playbooks')
            .select('rules_text')
            .eq('team_id', teamId)
            .maybeSingle();
            
        if (error) {
            console.error('Error fetching playbook:', error);
            setError('Failed to load playbook.');
        } else if (data && data.rules_text) {
            setRulesText(data.rules_text);
        } else {
            setRulesText(PRESET_PLAYBOOKS[0].rules);
            setActivePreset('mutual-nda');
        }
        setLoading(false);
    };

    const handleApplyPreset = (preset: PresetPlaybook) => {
        setRulesText(preset.rules);
        setActivePreset(preset.id);
        toast.success(`Loaded "${preset.title}" into active playbook.`);
    };

    const handleSave = async () => {
        if (!profile?.current_team_id) {
            toast.success('Playbook rules cached locally for your current session.');
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
            return;
        }
        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const { error } = await supabase
                .from('playbooks')
                .upsert({ 
                    team_id: profile.current_team_id, 
                    rules_text: rulesText 
                }, { onConflict: 'team_id' });
                
            if (error) throw error;
            
            setSuccess(true);
            toast.success('Playbook saved successfully to RAG database.');
            setTimeout(() => setSuccess(false), 3000);
        } catch (err: any) {
            setError(err.message);
            toast.error(`Save failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const toastId = toast.loading('Extracting text from document...');
            const text = await parseDocument(file);
            setRulesText(prev => prev ? prev + '\n\n' + text : text);
            toast.success('Document text loaded successfully. Remember to click Save.', { id: toastId });
        } catch (err: any) {
            toast.error(`Failed to load document: ${err.message}`);
        }
        
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div className="w-full max-w-5xl mx-auto space-y-6 animate-fade-in pb-12">
            <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Autonomous Negotiation Playbook Engine
                </div>
                <h2 className={`text-2xl md:text-3xl font-bold mb-2 ${currentTheme.text}`}>Custom Negotiation Playbooks</h2>
                <p className={`${currentTheme.textMuted} text-sm md:text-base`}>
                    Configure standard positions, dealbreakers, and fallback clauses for your firm. The AI Contract Reviewer will automatically enforce these guidelines and redline agreements against them.
                </p>
            </div>

            {/* Presets Gallery */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PRESET_PLAYBOOKS.map(preset => {
                    const isSelected = activePreset === preset.id;
                    return (
                        <div
                            key={preset.id}
                            onClick={() => handleApplyPreset(preset)}
                            className={`p-4 rounded-xl border cursor-pointer transition-all ${
                                isSelected
                                    ? 'bg-blue-600/10 border-blue-500 shadow-md shadow-blue-500/10'
                                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                    {preset.category}
                                </span>
                                {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                            </div>
                            <h4 className="text-sm font-semibold text-slate-200 line-clamp-1">{preset.title}</h4>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{preset.description}</p>
                        </div>
                    );
                })}
            </div>

            {error && (
                <div className="p-4 bg-red-100 text-red-700 rounded-lg text-sm border border-red-200">
                    {error}
                </div>
            )}

            {success && (
                <div className="p-4 bg-green-100 text-green-700 rounded-lg text-sm border border-green-200">
                    Playbook saved successfully! The AI will now use these rules for all future contract audits.
                </div>
            )}

            {/* Rules Editor Card */}
            <div className={`p-6 rounded-xl shadow-sm ${currentTheme.card} border ${currentTheme.border}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${currentTheme.primary} bg-opacity-10 text-blue-600`}>
                            <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className={`text-lg font-semibold ${currentTheme.text}`}>Playbook Directives & Fallback Positions</h3>
                            <p className={`text-xs ${currentTheme.textMuted}`}>Customized rules enforced across all contracts and redlines.</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleFileUpload} 
                            className="hidden" 
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${currentTheme.button} bg-opacity-10 hover:bg-opacity-20`}
                        >
                            <Upload className="w-3.5 h-3.5" />
                            Import (.txt, .md)
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={loading}
                            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold transition-all bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 shadow-md shadow-blue-600/20`}
                        >
                            <Save className="w-3.5 h-3.5" />
                            {loading ? 'Saving...' : 'Save Playbook Rules'}
                        </button>
                    </div>
                </div>

                <div className="mb-4 text-xs bg-blue-950/30 p-3.5 rounded-lg border border-blue-900/50 text-blue-300">
                    <strong className="block mb-1.5 font-bold text-blue-200">Best Practices for Autonomous Contract Redlining:</strong>
                    <ul className="list-disc pl-4 space-y-1 opacity-90">
                        <li><strong>Numbered Rules:</strong> Clear, numbered clauses are prioritized by the AI parser.</li>
                        <li><strong>Fallback Thresholds:</strong> Specify secondary positions (e.g., "If 1x annual cap is rejected, compromise on 2x. Never unlimited.")</li>
                        <li><strong>Mandatory Inclusions:</strong> Define required mutualities (e.g., "Always require mutual non-solicitation with 12-month limit.")</li>
                    </ul>
                </div>

                <textarea
                    value={rulesText}
                    onChange={(e) => setRulesText(e.target.value)}
                    placeholder="1. Never accept Net 90 payment terms; require Net 30.&#10;2. Mutual indemnification is required.&#10;3. Venue must be in Travis County, Texas."
                    className={`w-full h-[380px] p-4 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none ${currentTheme.input} font-mono text-sm leading-relaxed`}
                />
            </div>
        </div>
    );
};
