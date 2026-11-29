import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface TierAccess {
    free: boolean;
    pro: boolean;
    enterprise: boolean;
}

export interface EscrowState {
    isGloballyEnabled: boolean;
    tierAccess: TierAccess;
    individualOverrides: Record<string, boolean>; // email or user id -> explicit true / false
    guaranteeAmount: number;
    partnerName: string;

    // Actions
    setGloballyEnabled: (enabled: boolean) => void;
    setTierAccess: (tier: keyof TierAccess, enabled: boolean) => void;
    setUserOverride: (identifier: string, enabled: boolean) => void;
    removeUserOverride: (identifier: string) => void;
    setGuaranteeAmount: (amount: number) => void;

    // Helper evaluation
    isEscrowAvailable: (userEmailOrId?: string | null, subscriptionTier?: string | null, isPremium?: boolean) => boolean;
}

export const useEscrowStore = create<EscrowState>()(
    persist(
        (set, get) => ({
            isGloballyEnabled: true,
            tierAccess: {
                free: false,
                pro: true,
                enterprise: true,
            },
            individualOverrides: {},
            guaranteeAmount: 25000,
            partnerName: 'Legal Eagle Verified Escrow & Guarantee',

            setGloballyEnabled: (enabled: boolean) => set({ isGloballyEnabled: enabled }),

            setTierAccess: (tier, enabled) => set((state) => ({
                tierAccess: {
                    ...state.tierAccess,
                    [tier]: enabled,
                }
            })),

            setUserOverride: (identifier, enabled) => set((state) => ({
                individualOverrides: {
                    ...state.individualOverrides,
                    [identifier.toLowerCase().trim()]: enabled,
                }
            })),

            removeUserOverride: (identifier) => set((state) => {
                const updated = { ...state.individualOverrides };
                delete updated[identifier.toLowerCase().trim()];
                return { individualOverrides: updated };
            }),

            setGuaranteeAmount: (amount: number) => set({ guaranteeAmount: amount }),

            isEscrowAvailable: (userEmailOrId?: string | null, subscriptionTier?: string | null, isPremium?: boolean) => {
                const state = get();
                if (!state.isGloballyEnabled) return false;

                // 1. Check individual user overrides
                if (userEmailOrId) {
                    const normalized = userEmailOrId.toLowerCase().trim();
                    if (state.individualOverrides[normalized] !== undefined) {
                        return state.individualOverrides[normalized];
                    }
                }

                // 2. Check subscription tier
                const tier = (subscriptionTier || 'free').toLowerCase();
                if (tier.includes('enterprise')) return state.tierAccess.enterprise;
                if (tier.includes('pro') || isPremium) return state.tierAccess.pro;
                return state.tierAccess.free;
            }
        }),
        {
            name: 'legaleagle-escrow-settings'
        }
    )
);
